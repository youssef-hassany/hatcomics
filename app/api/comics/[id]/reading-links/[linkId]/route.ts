import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { readingLinkSchema } from "@/lib/reading-links";

type Context = { params: Promise<{ id: string; linkId: string }> };

const fail = (status: number, message: string) =>
  NextResponse.json({ status: "error", message }, { status });

const findLink = ({ id, linkId }: { id: string; linkId: string }) =>
  prisma.readingLink.findFirst({
    where: { id: linkId, comicId: id },
    select: { id: true, url: true, comicId: true, comic: { select: { readingLinks: true } } },
  });

/**
 * Drops the copy of a link that its comic may still keep as a plain url, from
 * before links had their own table. The comic page falls back to those urls when
 * a comic has no other links, so a deleted link would come straight back.
 */
const dropPlainCopy = ({ url, comicId, comic }: NonNullable<Awaited<ReturnType<typeof findLink>>>) =>
  prisma.comic.update({
    where: { id: comicId },
    data: { readingLinks: comic.readingLinks.filter((plain) => plain !== url) },
  });

/** Edits a reading link. */
export async function PATCH(request: NextRequest, { params }: Context) {
  try {
    const guard = await requireAdmin();
    if (!guard.ok) return guard.response;

    const body = readingLinkSchema.safeParse(await request.json().catch(() => null));
    if (!body.success) return fail(400, body.error.issues[0].message);

    const link = await findLink(await params);
    if (!link) return fail(404, "Reading link not found");

    const [updated] = await prisma.$transaction([
      prisma.readingLink.update({ where: { id: link.id }, data: body.data }),
      dropPlainCopy(link),
    ]);
    return NextResponse.json({ status: "success", data: updated });
  } catch (error) {
    console.error("PATCH /comics/reading-links/[linkId] error:", error);
    return fail(500, "Internal server error");
  }
}

/** Deletes a reading link. */
export async function DELETE(_request: NextRequest, { params }: Context) {
  try {
    const guard = await requireAdmin();
    if (!guard.ok) return guard.response;

    const link = await findLink(await params);
    if (!link) return fail(404, "Reading link not found");

    await prisma.$transaction([
      prisma.readingLink.delete({ where: { id: link.id } }),
      dropPlainCopy(link),
    ]);
    return NextResponse.json({ status: "success", data: { id: link.id } });
  } catch (error) {
    console.error("DELETE /comics/reading-links/[linkId] error:", error);
    return fail(500, "Internal server error");
  }
}
