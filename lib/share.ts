import "server-only";
import { cache } from "react";
import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { formatReleaseType } from "@/lib/release";
import type { CardInput } from "@/lib/og/render";
import {
  SECTIONS,
  type SectionKey,
  excerpt,
  firstImage,
  fullTitle,
  pageMetadata,
  languageOf,
  plainText,
} from "@/lib/seo";

/*
 * What a page says about itself when shared or indexed. One loader per kind
 * feeds both the page's <head> (generateMetadata) and its share card
 * (/og/[kind]/[id]), so the link preview text and image always agree.
 * Spoilers and drafts are hidden here.
 */

export type ShareKind = "review" | "post" | "thought" | "list" | "roadmap" | "comic" | "release" | "section";

export type Share = {
  kind: ShareKind;
  id: string;
  title: string;
  description: string;
  path: string;
  type: "article" | "website";
  publishedTime?: Date;
  modifiedTime?: Date;
  authors?: string[];
  noIndex?: boolean;
  /** Share-card content; null = use the site card (drafts). */
  card: CardInput | null;
};

const SPOILER_NOTE = "Contains spoilers. Open it on HatComics to read it.";
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

// Release titles often repeat the comic's name ("Batman: Year One TPB").
const releaseName = (comic: string, release: string) =>
  release.toLowerCase().includes(comic.toLowerCase()) ? release : `${comic} - ${release}`;

export const getReviewShare = cache(async (id: string): Promise<Share | null> => {
  const r = await prisma.review.findUnique({
    where: { id },
    select: {
      rating: true,
      description: true,
      spoiler: true,
      createdAt: true,
      updatedAt: true,
      user: { select: { username: true } },
      comic: { select: { name: true, image: true } },
      release: { select: { title: true, coverImage: true } },
    },
  });
  if (!r) return null;

  const target = r.release ? releaseName(r.comic.name, r.release.title) : r.comic.name;
  const text = plainText(r.description);
  const by = `@${r.user.username}`;
  return {
    kind: "review",
    id,
    title: `${target}: review by ${by}`,
    description: r.spoiler
      ? `${r.rating}/5 stars from ${by}. ${SPOILER_NOTE}`
      : text
        ? `${r.rating}/5 stars from ${by}: ${excerpt(text, 130)}`
        : `${by} rated ${target} ${r.rating} out of 5 stars on HatComics.`,
    path: `/reviews/${id}`,
    type: "article",
    publishedTime: r.createdAt,
    modifiedTime: r.updatedAt,
    authors: [r.user.username],
    card: {
      label: r.spoiler ? "Review · spoilers" : "Review",
      title: target,
      rating: r.rating,
      meta: `by ${by}`,
      excerpt: r.spoiler ? SPOILER_NOTE : text,
      cover: r.release?.coverImage ?? r.comic.image,
    },
  };
});

const getPost = cache((id: string) =>
  prisma.post.findUnique({
    where: { id },
    select: {
      title: true,
      content: true,
      attachments: true,
      isDraft: true,
      hasSpoiler: true,
      createdAt: true,
      updatedAt: true,
      user: { select: { username: true } },
      comic: { select: { name: true, image: true } },
    },
  }),
);

export const getPostShare = cache(async (id: string): Promise<Share | null> => {
  const p = await getPost(id);
  if (!p) return null;

  const by = `@${p.user.username}`;
  const text = plainText(p.content);
  const title = p.title?.trim() || `Post by ${by}`;
  return {
    kind: "post",
    id,
    title,
    description: p.isDraft
      ? `A draft post by ${by} on HatComics.`
      : text
        ? excerpt(text)
        : `${title}, a post by ${by} on HatComics.`,
    path: `/posts/${id}`,
    type: "article",
    publishedTime: p.createdAt,
    modifiedTime: p.updatedAt,
    authors: [p.user.username],
    noIndex: p.isDraft,
    card: p.isDraft
      ? null
      : {
          label: "Post",
          title,
          meta: `by ${by}`,
          excerpt: text,
          cover: firstImage(p.content) ?? p.attachments[0] ?? null,
        },
  };
});

/** A book club thought: a post attached to a comic. */
export const getThoughtShare = cache(async (id: string): Promise<Share | null> => {
  const p = await getPost(id);
  if (!p) return null;

  const by = `@${p.user.username}`;
  const comic = p.comic?.name ?? "a comic";
  const text = plainText(p.content);
  return {
    kind: "thought",
    id,
    title: `${by} on ${comic} (book club)`,
    description: p.hasSpoiler
      ? `${by} shared a thought on ${comic}. ${SPOILER_NOTE}`
      : text
        ? `${by} on ${comic}: ${excerpt(text, 130)}`
        : `${by} shared a thought on ${comic} in the HatComics book club.`,
    path: `/book-club/${id}`,
    type: "article",
    publishedTime: p.createdAt,
    modifiedTime: p.updatedAt,
    authors: [p.user.username],
    card: {
      label: p.hasSpoiler ? "Book club · spoilers" : "Book club",
      title: comic,
      meta: `${by}'s thought`,
      excerpt: p.hasSpoiler ? SPOILER_NOTE : text,
      cover: p.comic?.image ?? null,
    },
  };
});

export const getListShare = cache(async (id: string): Promise<Share | null> => {
  const l = await prisma.list.findUnique({
    where: { id },
    select: {
      title: true,
      description: true,
      image: true,
      type: true,
      createdAt: true,
      updatedAt: true,
      creator: { select: { username: true } },
      entries: { orderBy: { order: "asc" }, take: 6, select: { title: true, image: true } },
      _count: { select: { entries: true } },
    },
  });
  if (!l) return null;

  const by = `@${l.creator.username}`;
  const ranked = l.type === "numbered";
  const picks = l.entries
    .map((e, i) => (ranked ? `${i + 1}. ${e.title}` : e.title))
    .join(ranked ? "  " : " · ");
  const text = plainText(l.description) || picks;
  // Short description: show the first picks after it so the card isn't empty.
  const cardText = text !== picks && text.length < 120 && picks ? `${text}\n${picks}` : text;
  const count = plural(l._count.entries, "item", "items");
  return {
    kind: "list",
    id,
    title: l.title,
    description: text
      ? excerpt(`${ranked ? "Ranked list" : "List"} by ${by} (${count}): ${text}`)
      : `A list of ${count} by ${by} on HatComics.`,
    path: `/lists/${id}`,
    type: "article",
    publishedTime: l.createdAt,
    modifiedTime: l.updatedAt,
    authors: [l.creator.username],
    card: {
      label: ranked ? "Ranked list" : "List",
      title: l.title,
      meta: `${count} · by ${by}`,
      excerpt: cardText,
      cover: l.image ?? l.entries.find((e) => e.image)?.image ?? null,
    },
  };
});

export const getRoadmapShare = cache(async (id: string): Promise<Share | null> => {
  const r = await prisma.roadmap.findUnique({
    where: { id },
    select: {
      title: true,
      description: true,
      image: true,
      isPublic: true,
      createdAt: true,
      updatedAt: true,
      creator: { select: { username: true } },
      entries: { orderBy: { order: "asc" }, take: 5, select: { comicName: true, image: true } },
      _count: { select: { entries: true } },
    },
  });
  if (!r) return null;

  const by = `@${r.creator.username}`;
  const stops = plural(r._count.entries, "stop", "stops");
  const path = r.entries.length ? `Start with ${r.entries.map((e) => e.comicName).join(" → ")}` : "";
  const text = plainText(r.description) || path;
  const cardText = text !== path && text.length < 120 && path ? `${text}\n${path}` : text;
  const draft = !r.isPublic;
  return {
    kind: "roadmap",
    id,
    title: `${r.title}: reading order`,
    description: draft
      ? `A draft reading roadmap by ${by} on HatComics.`
      : text
        ? excerpt(`Reading order by ${by} (${stops}). ${text}`)
        : `A reading order with ${stops} by ${by} on HatComics.`,
    path: `/roadmaps/${id}`,
    type: "article",
    publishedTime: r.createdAt,
    modifiedTime: r.updatedAt,
    authors: [r.creator.username],
    noIndex: draft,
    card: draft
      ? null
      : {
          label: "Reading roadmap",
          title: r.title,
          meta: `${stops} · by ${by}`,
          excerpt: cardText,
          cover: r.image ?? r.entries.find((e) => e.image)?.image ?? null,
        },
  };
});

export const getComicShare = cache(async (id: string): Promise<Share | null> => {
  const c = await prisma.comic.findUnique({
    where: { id },
    select: {
      name: true,
      description: true,
      image: true,
      publisher: true,
      authors: true,
      numberOfIssues: true,
      averageRating: true,
      totalReviews: true,
      createdAt: true,
      updatedAt: true,
    },
  });
  if (!c) return null;

  const text = plainText(c.description);
  const writers = c.authors.length ? `by ${c.authors.slice(0, 3).join(", ")}` : "";
  const facts = [c.publisher, writers, plural(c.numberOfIssues, "issue", "issues")].filter(Boolean).join(" · ");
  const rating =
    c.averageRating != null && c.totalReviews > 0
      ? `Rated ${c.averageRating.toFixed(1)}/5 from ${plural(c.totalReviews, "review", "reviews")}. `
      : "";
  return {
    kind: "comic",
    id,
    title: c.name,
    description: excerpt(`${c.name} (${facts}). ${rating}${text || "Reviews, release list and where to read it on HatComics."}`),
    path: `/comics/${id}`,
    type: "website",
    modifiedTime: c.updatedAt,
    card: {
      label: "Comic",
      title: c.name,
      rating: c.totalReviews > 0 ? c.averageRating : null,
      meta: [c.publisher, plural(c.totalReviews, "review", "reviews")].join(" · "),
      excerpt: text || [writers, plural(c.numberOfIssues, "issue", "issues")].filter(Boolean).join(" · "),
      cover: c.image,
    },
  };
});

export const getReleaseShare = cache(async (id: string): Promise<Share | null> => {
  const r = await prisma.release.findUnique({
    where: { id },
    select: {
      comicId: true,
      title: true,
      releaseType: true,
      releaseDate: true,
      coverImage: true,
      description: true,
      averageRating: true,
      totalReviews: true,
      createdAt: true,
      updatedAt: true,
      comic: { select: { name: true, image: true, publisher: true } },
    },
  });
  if (!r) return null;

  const name = releaseName(r.comic.name, r.title);
  const type = formatReleaseType(r.releaseType);
  const date = r.releaseDate?.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
  const facts = [type, r.comic.publisher, date && `released ${date}`].filter(Boolean).join(" · ");
  const text = plainText(r.description);
  return {
    kind: "release",
    id,
    title: name,
    description: excerpt(`${name} (${facts}). ${text || "Reviews and details on HatComics."}`),
    path: `/comics/${r.comicId}/releases/${id}`,
    type: "website",
    modifiedTime: r.updatedAt,
    card: {
      label: type,
      title: name,
      rating: r.totalReviews > 0 ? r.averageRating : null,
      meta: [r.comic.publisher, date].filter(Boolean).join(" · "),
      excerpt: text,
      cover: r.coverImage ?? r.comic.image,
    },
  };
});

export function getSectionShare(key: string): Share | null {
  if (!(key in SECTIONS)) return null;
  const s = SECTIONS[key as SectionKey];
  return {
    kind: "section",
    id: key,
    title: s.title,
    description: s.description,
    path: s.path,
    type: "website",
    card: { label: s.label, title: s.title, excerpt: s.description },
  };
}

export const shareLoaders: Record<ShareKind, (id: string) => Promise<Share | null> | Share | null> = {
  review: getReviewShare,
  post: getPostShare,
  thought: getThoughtShare,
  list: getListShare,
  roadmap: getRoadmapShare,
  comic: getComicShare,
  release: getReleaseShare,
  section: getSectionShare,
};

/** Page metadata for a share; the card URL is versioned so edits show up. */
export function shareMetadata(s: Share): Metadata {
  const v = s.modifiedTime ? `?v=${s.modifiedTime.getTime()}` : "";
  return pageMetadata({
    title: s.title,
    description: s.description,
    path: s.path,
    image: s.card ? `/og/${s.kind}/${s.id}${v}` : undefined,
    type: s.type,
    publishedTime: s.publishedTime,
    modifiedTime: s.modifiedTime,
    authors: s.authors,
    noIndex: s.noIndex,
    lang: languageOf(`${s.title} ${s.description}`),
  });
}

export const notFoundMetadata = (what: string): Metadata => ({
  title: { absolute: fullTitle(`${what} not found`) },
  robots: { index: false, follow: false },
});
