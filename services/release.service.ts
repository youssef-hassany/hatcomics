import { prisma } from "@/lib/db";
import { ServiceError } from "@/lib/errors";
import { sortReleases } from "@/lib/release";
import { ReleaseType } from "@prisma/client";
import { z } from "zod";
import { uploadImageToR2FromServer } from "@/lib/upload-media";
import { removeMedia } from "@/lib/media";
import { mediaService } from "@/services/media.service";

const createReleaseSchema = z
  .object({
    releaseType: z.nativeEnum(ReleaseType),
    releaseTitle: z.string().trim().min(1).max(200),
    issueNumber: z.string().trim().max(20).optional(),
    volumeNumber: z.string().trim().max(20).optional(),
    releaseDate: z.coerce.date().optional(),
    coverImage: z.string().url().optional(),
    description: z.string().trim().max(2000).optional(),
    pageCount: z.number().int().positive().optional(),
  })
  .refine((d) => d.releaseType !== "issue" || !!d.issueNumber, {
    message: "issueNumber is required for issues", // adjust to your enum values
    path: ["issueNumber"],
  });

export type CreateReleaseInput = z.infer<typeof createReleaseSchema>;

const CAN_MANAGE_RELEASES = ["admin", "owner"]; // adjust to your roles

async function assertCanManage(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });
  if (!user || !CAN_MANAGE_RELEASES.includes(user.role)) {
    throw new ServiceError(403, "Forbidden");
  }
}

const MAX_BULK = 500;

const MAX_COVER_BYTES = 10 * 1024 * 1024;

const bulkCreateSchema = z
  .object({
    releaseType: z.nativeEnum(ReleaseType),
    start: z.number().int().min(0),
    end: z.number().int().min(0),
    // "{n}" is replaced by the number, e.g. "Issue #{n}" -> "Issue #7"
    titleTemplate: z.string().trim().min(1).max(200).optional(),
    skipExisting: z.boolean().default(true),
  })
  .refine((d) => d.end >= d.start, {
    message: "end must be greater than or equal to start",
    path: ["end"],
  })
  .refine((d) => d.end - d.start + 1 <= MAX_BULK, {
    message: `You can create at most ${MAX_BULK} releases at once`,
    path: ["end"],
  });

// adjust to your enum values: which types use volumeNumber vs issueNumber
const usesVolumeNumber = (type: ReleaseType) => type === "volume";

const defaultTemplate = (type: ReleaseType) =>
  usesVolumeNumber(type) ? "Volume {n}" : "Issue #{n}";

export const releaseService = {
  async create(userId: string, comicId: string, body: unknown) {
    await assertCanManage(userId);

    const parsed = createReleaseSchema.safeParse(body);
    if (!parsed.success) {
      throw new ServiceError(400, "Invalid data", parsed.error.flatten());
    }
    const { releaseTitle, ...data } = parsed.data;

    const comic = await prisma.comic.findUnique({
      where: { id: comicId },
      select: { id: true },
    });
    if (!comic) throw new ServiceError(404, "Comic not found");

    // No cover = none stored; pages show the comic's cover, marked, instead.
    // "Use the comic's cover" in the form sends the comic's image explicitly.
    return prisma.release.create({
      data: { ...data, title: releaseTitle, comicId },
    });
  },

  // Uploads a cover photo for a release form; returns its URL to save with it.
  async uploadCover(userId: string, file: unknown) {
    await assertCanManage(userId);
    if (!(file instanceof File) || file.size === 0) {
      throw new ServiceError(400, "Choose an image to upload");
    }
    if (!file.type.startsWith("image/")) {
      throw new ServiceError(400, "Only image files can be used as a cover");
    }
    if (file.size > MAX_COVER_BYTES) {
      throw new ServiceError(400, "That image is too big (10 MB max)");
    }
    const { fileUrl } = await uploadImageToR2FromServer(file, "release-covers");
    return { fileUrl };
  },

  // Replaces every field from the edit form; fields left empty are cleared.
  async update(userId: string, comicId: string, releaseId: string, body: unknown) {
    await assertCanManage(userId);

    const parsed = createReleaseSchema.safeParse(body);
    if (!parsed.success) {
      throw new ServiceError(400, "Invalid data", parsed.error.flatten());
    }
    const d = parsed.data;

    const existing = await prisma.release.findFirst({
      where: { id: releaseId, comicId },
      select: { coverImage: true },
    });
    if (!existing) throw new ServiceError(404, "Release not found");

    const release = await prisma.release.update({
      where: { id: releaseId },
      data: {
        releaseType: d.releaseType,
        title: d.releaseTitle,
        issueNumber: d.issueNumber || null,
        volumeNumber: d.volumeNumber || null,
        releaseDate: d.releaseDate ?? null,
        coverImage: d.coverImage ?? null,
        description: d.description || null,
        pageCount: d.pageCount ?? null,
      },
    });
    if (existing.coverImage && existing.coverImage !== release.coverImage) {
      removeMedia([existing.coverImage], (urls) => mediaService.onCovers(urls));
    }
    return release;
  },

  // Deletes the release and its reviews (cascade). Book club thoughts about it
  // stay and lose the link. Comic stats only count title-level reviews, so
  // they don't change.
  async remove(userId: string, comicId: string, releaseId: string) {
    await assertCanManage(userId);

    const [existing, media] = await Promise.all([
      prisma.release.findFirst({
        where: { id: releaseId, comicId },
        select: { coverImage: true },
      }),
      mediaService.ofReviews({ releaseId }),
    ]);
    if (!existing) throw new ServiceError(404, "Release not found");

    await prisma.release.delete({ where: { id: releaseId } });
    removeMedia(media);
    if (existing.coverImage) removeMedia([existing.coverImage], (urls) => mediaService.onCovers(urls));
    return { id: releaseId };
  },

  // Slim rows for the grid (no description), in natural order: 1, 2, ... 10, 1.1, 1A, Annual
  async listByComic(comicId: string) {
    const releases = await prisma.release.findMany({
      where: { comicId },
      select: {
        id: true,
        comicId: true,
        releaseType: true,
        title: true,
        issueNumber: true,
        volumeNumber: true,
        releaseDate: true,
        coverImage: true,
        pageCount: true,
        averageRating: true,
        totalReviews: true,
      },
    });

    return sortReleases(releases);
  },

  // Full release for the inline panel (includes description) plus whether the
  // viewer already reviewed it. Anonymous viewers are allowed.
  async getById(userId: string | null, comicId: string, releaseId: string) {
    const release = await prisma.release.findFirst({
      where: { id: releaseId, comicId },
    });
    if (!release) throw new ServiceError(404, "Release not found");

    const review = userId
      ? await prisma.review.findFirst({
          where: { userId, comicId, releaseId },
          select: { id: true },
        })
      : null;

    return { ...release, isReviewed: !!review };
  },

  async createBulk(userId: string, comicId: string, body: unknown) {
    await assertCanManage(userId);

    if (!comicId) {
      throw new ServiceError(400, "Comic ID is required");
    }

    const parsed = bulkCreateSchema.safeParse(body);

    if (!parsed.success) {
      throw new ServiceError(400, "Invalid data", parsed.error.flatten());
    }

    const { releaseType, start, end, skipExisting } = parsed.data;
    const template = parsed.data.titleTemplate ?? defaultTemplate(releaseType);

    // Keep the rest of your existing implementation unchanged.

    const comic = await prisma.comic.findUnique({
      where: { id: comicId },
      select: { id: true, image: true },
    });
    if (!comic) throw new ServiceError(404, "Comic not found");

    const numberField = usesVolumeNumber(releaseType)
      ? "volumeNumber"
      : "issueNumber";

    return prisma.$transaction(async (tx) => {
      let numbers = Array.from({ length: end - start + 1 }, (_, i) =>
        String(start + i),
      );

      // Skip numbers that already exist for this comic + type
      let skipped: string[] = [];
      if (skipExisting) {
        const existing = await tx.release.findMany({
          where: { comicId, releaseType, [numberField]: { in: numbers } },
          select: { issueNumber: true, volumeNumber: true },
        });
        const taken = new Set(existing.map((r) => r[numberField]));
        skipped = numbers.filter((n) => taken.has(n));
        numbers = numbers.filter((n) => !taken.has(n));
      }

      if (numbers.length === 0) {
        return { created: 0, skipped };
      }

      const result = await tx.release.createMany({
        data: numbers.map((n) => ({
          comicId,
          releaseType,
          title: template.replaceAll("{n}", n),
          [numberField]: n,
        })),
      });

      return { created: result.count, skipped };
    });
  },
};
