import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db";
import { SITE_URL } from "@/lib/seo";
import { characterList, getAllComics } from "@/lib/browse";

// Rebuilt at most once an hour.
export const revalidate = 3600;

const LIMIT = 10000;

/**
 * Pages a signed-out visitor (and so a search engine) can open. Listing
 * pages like /comics and /reviews need a sign-in (middleware.ts), so they
 * are left out; their items are listed individually instead.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const url = (path: string) => `${SITE_URL}${path}`;
  // The English and Arabic landing pages are translations of each other.
  const languages = { en: url("/"), ar: url("/ar") };
  const fixed: MetadataRoute.Sitemap = [
    { url: url("/"), changeFrequency: "daily", priority: 1, alternates: { languages } },
    { url: url("/ar"), changeFrequency: "weekly", priority: 0.9, alternates: { languages } },
    { url: url("/browse"), changeFrequency: "daily", priority: 0.8 },
    { url: url("/lists"), changeFrequency: "daily", priority: 0.7 },
    { url: url("/top-users"), changeFrequency: "daily", priority: 0.5 },
    { url: url("/studio"), changeFrequency: "monthly", priority: 0.5 },
    { url: url("/studio/creator"), changeFrequency: "monthly", priority: 0.6 },
    { url: url("/studio/reader"), changeFrequency: "monthly", priority: 0.5 },
    { url: url("/community"), changeFrequency: "monthly", priority: 0.5 },
    { url: url("/about"), changeFrequency: "yearly", priority: 0.3 },
    { url: url("/sign-up"), changeFrequency: "yearly", priority: 0.3 },
  ];

  try {
    const [comics, releases, reviews, posts, thoughts, lists, roadmaps] = await Promise.all([
      prisma.comic.findMany({ select: { id: true, updatedAt: true }, orderBy: { updatedAt: "desc" }, take: LIMIT }),
      prisma.release.findMany({
        select: { id: true, comicId: true, updatedAt: true },
        orderBy: { updatedAt: "desc" },
        take: LIMIT,
      }),
      prisma.review.findMany({ select: { id: true, updatedAt: true }, orderBy: { updatedAt: "desc" }, take: LIMIT }),
      prisma.post.findMany({
        where: { isDraft: false, comicId: null },
        select: { id: true, updatedAt: true },
        orderBy: { updatedAt: "desc" },
        take: LIMIT,
      }),
      prisma.post.findMany({
        where: { isDraft: false, comicId: { not: null } },
        select: { id: true, updatedAt: true },
        orderBy: { updatedAt: "desc" },
        take: LIMIT,
      }),
      prisma.list.findMany({ select: { id: true, updatedAt: true }, orderBy: { updatedAt: "desc" }, take: LIMIT }),
      prisma.roadmap.findMany({
        where: { isPublic: true },
        select: { id: true, updatedAt: true },
        orderBy: { updatedAt: "desc" },
        take: LIMIT,
      }),
    ]);

    const entries = (
      items: { id: string; updatedAt: Date }[],
      path: (item: { id: string }) => string,
      priority: number,
    ): MetadataRoute.Sitemap =>
      items.map((item) => ({ url: url(path(item)), lastModified: item.updatedAt, priority }));

    const characters = characterList(await getAllComics()).map((c) => ({
      url: url(`/characters/${c.slug}`),
      changeFrequency: "weekly" as const,
      priority: 0.7,
    }));

    return [
      ...fixed,
      ...characters,
      ...entries(comics, (c) => `/comics/${c.id}`, 0.9),
      ...comics.map((c) => ({ url: url(`/comics/${c.id}/comic-thoughts`), priority: 0.4 })),
      ...releases.map((r) => ({
        url: url(`/comics/${r.comicId}/releases/${r.id}`),
        lastModified: r.updatedAt,
        priority: 0.6,
      })),
      ...entries(reviews, (r) => `/reviews/${r.id}`, 0.7),
      ...entries(roadmaps, (r) => `/roadmaps/${r.id}`, 0.8),
      ...entries(lists, (l) => `/lists/${l.id}`, 0.7),
      ...entries(posts, (p) => `/posts/${p.id}`, 0.6),
      ...entries(thoughts, (t) => `/comic-thoughts/${t.id}`, 0.4),
    ];
  } catch (error) {
    console.error("Sitemap query failed:", error);
    return fixed;
  }
}
