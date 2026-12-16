import { SITE_URL, excerpt, languageOf, plainText } from "@/lib/seo";

/*
 * schema.org builders shared by the public pages. They tell Google, Bing and
 * AI crawlers what a page is (a comic, a reading order, a forum post), which
 * powers star ratings in results and lets assistants quote the right facts.
 * Spoiler text is never included.
 */

type Json = Record<string, unknown>;

/** JSON for a <script> tag: "<" is escaped so user text can't close the tag. */
export const jsonLdString = (data: object) =>
  JSON.stringify(data).replace(/</g, "\\u003c");

/** Site path or full URL → full URL. */
export const absoluteUrl = (pathOrUrl: string) =>
  /^https?:\/\//.test(pathOrUrl) ? pathOrUrl : `${SITE_URL}${pathOrUrl.startsWith("/") ? "" : "/"}${pathOrUrl}`;

const optionalImage = (src: string | null | undefined) => (src ? absoluteUrl(src) : undefined);

export const WEBSITE_ID = `${SITE_URL}/#website`;
export const ORGANIZATION_ID = `${SITE_URL}/#organization`;

/** Reference to the site publisher declared on the homepage. */
export const publisherRef = { "@id": ORGANIZATION_ID };

/** Wraps nodes in one document with a single @context. */
export const graph = (...nodes: (Json | null | undefined | false)[]) => ({
  "@context": "https://schema.org",
  "@graph": nodes.filter(Boolean),
});

export function breadcrumbs(items: { name: string; path: string }[]): Json {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

/** HatComics ratings go from 0.5 to 5 stars in half steps. */
export function aggregateRating(average: number | null | undefined, count: number): Json | undefined {
  if (!average || count < 1) return undefined;
  return {
    "@type": "AggregateRating",
    ratingValue: Math.round(average * 10) / 10,
    reviewCount: count,
    bestRating: 5,
    worstRating: 0.5,
  };
}

export const person = (username: string, photo?: string | null): Json => ({
  "@type": "Person",
  name: username,
  ...(photo && { image: optionalImage(photo) }),
});

type ReviewInput = {
  id: string;
  rating: number;
  description?: string | null;
  spoiler: boolean;
  createdAt: Date | string;
  updatedAt?: Date | string;
  user: { username: string; photo?: string | null };
};

const iso = (d: Date | string | null | undefined) =>
  d ? (typeof d === "string" ? d : d.toISOString()) : undefined;

/** A review as schema.org Review. The body is left out when it has spoilers. */
export function reviewNode(review: ReviewInput, itemReviewed?: Json): Json {
  const body = review.spoiler ? "" : plainText(review.description);
  return {
    "@type": "Review",
    url: absoluteUrl(`/reviews/${review.id}`),
    ...(itemReviewed && { itemReviewed }),
    reviewRating: {
      "@type": "Rating",
      ratingValue: review.rating,
      bestRating: 5,
      worstRating: 0.5,
    },
    author: person(review.user.username, review.user.photo),
    ...(body && { reviewBody: excerpt(body, 1000), inLanguage: languageOf(body) }),
    datePublished: iso(review.createdAt),
    ...(review.updatedAt && { dateModified: iso(review.updatedAt) }),
    publisher: publisherRef,
  };
}

type ComicInput = {
  id: string;
  name: string;
  publisher: string;
  authors: string[];
  characters: string[];
  numberOfIssues: number;
  image?: string | null;
  description?: string | null;
  averageRating?: number | null;
  totalReviews: number;
  ongoing?: boolean;
  isGraphicNovel?: boolean;
  createdAt: Date | string;
  updatedAt: Date | string;
};

type ReleaseInput = {
  id: string;
  title: string;
  releaseType: string;
  issueNumber: string | null;
  volumeNumber: string | null;
  releaseDate: Date | string | null;
  coverImage: string | null;
  pageCount: number | null;
  averageRating: number | null;
  totalReviews: number;
};

/** Publishers are stored as short lowercase keys ("dc", "marvel"). */
const PUBLISHERS: Record<string, string> = {
  dc: "DC Comics",
  marvel: "Marvel Comics",
  image: "Image Comics",
  "dark horse": "Dark Horse Comics",
  idw: "IDW Publishing",
  boom: "BOOM! Studios",
};

export const publisherName = (key: string) =>
  PUBLISHERS[key.trim().toLowerCase()] ?? key.replace(/\b\w/g, (c) => c.toUpperCase());

const MAX_PARTS = 100;
const MAX_REVIEWS = 10;

/** One-line summary of a comic, for descriptions and AI answers. */
export function comicSummary(comic: ComicInput): string {
  const own = plainText(comic.description);
  if (own) return excerpt(own, 300);
  const authors = comic.authors.filter((a) => !comic.name.toLowerCase().includes(a.toLowerCase()));
  const by = authors.length ? ` by ${authors.join(", ")}` : "";
  const issues = comic.isGraphicNovel
    ? "graphic novel"
    : `${comic.numberOfIssues} issue${comic.numberOfIssues === 1 ? "" : "s"}${comic.ongoing ? ", ongoing" : ""}`;
  const cast = comic.characters.length ? ` Characters: ${comic.characters.slice(0, 6).join(", ")}.` : "";
  return `${comic.name}${by}, published by ${publisherName(comic.publisher)} (${issues}).${cast}`;
}

export function comicNode(comic: ComicInput, releases: ReleaseInput[], reviews: ReviewInput[]): Json {
  const url = absoluteUrl(`/comics/${comic.id}`);
  const ref = { "@id": `${url}#comic` };
  return {
    "@type": comic.isGraphicNovel ? "Book" : "ComicSeries",
    "@id": ref["@id"],
    url,
    name: comic.name,
    description: comicSummary(comic),
    image: optionalImage(comic.image),
    publisher: { "@type": "Organization", name: publisherName(comic.publisher) },
    ...(comic.authors.length && {
      author: comic.authors.map((name) => ({ "@type": "Person", name })),
    }),
    ...(comic.characters.length && {
      character: comic.characters.map((name) => ({ "@type": "Person", name })),
    }),
    ...(comic.isGraphicNovel && { bookFormat: "https://schema.org/GraphicNovel" }),
    aggregateRating: aggregateRating(comic.averageRating, comic.totalReviews),
    review: reviews.slice(0, MAX_REVIEWS).map((r) => reviewNode(r)),
    ...(releases.length && {
      hasPart: releases.slice(0, MAX_PARTS).map((r) => releaseNode(comic, r, false)),
    }),
    dateCreated: iso(comic.createdAt),
    dateModified: iso(comic.updatedAt),
    mainEntityOfPage: url,
    isPartOf: { "@id": WEBSITE_ID },
  };
}

/** A release (issue, volume, TPB, omnibus) of a comic. */
export function releaseNode(
  comic: { id: string; name: string },
  release: ReleaseInput,
  full = true,
): Json {
  const url = absoluteUrl(`/comics/${comic.id}/releases/${release.id}`);
  const isIssue = release.releaseType === "issue";
  return {
    "@type": isIssue ? "ComicIssue" : "Book",
    ...(full && { "@id": `${url}#release` }),
    url,
    name: release.title,
    ...(isIssue && release.issueNumber && { issueNumber: release.issueNumber }),
    ...(!isIssue && release.volumeNumber && { volumeNumber: release.volumeNumber }),
    ...(!isIssue && { bookFormat: "https://schema.org/GraphicNovel" }),
    datePublished: iso(release.releaseDate),
    image: optionalImage(release.coverImage),
    ...(release.pageCount && { numberOfPages: release.pageCount }),
    ...(full && {
      isPartOf: { "@type": "ComicSeries", name: comic.name, url: absoluteUrl(`/comics/${comic.id}`) },
      aggregateRating: aggregateRating(release.averageRating, release.totalReviews),
    }),
  };
}

type OrderedEntry = {
  title: string;
  description?: string | null;
  comicId?: string | null;
  comicName: string;
  publisher?: string | null;
  image?: string | null;
  issueNumber?: string | null;
};

/**
 * A reading order or list page: a CollectionPage whose main entity is the
 * ordered ItemList of comics. `ranked` lists are numbered, others are not.
 */
export function collectionPage(input: {
  path: string;
  name: string;
  description?: string | null;
  image?: string | null;
  author: { username: string; photo?: string | null };
  datePublished: Date | string;
  dateModified?: Date | string;
  ordered: boolean;
  entries: OrderedEntry[];
  /** Lists can hold anything, not only comics. */
  itemType?: string;
}): Json {
  const url = absoluteUrl(input.path);
  const description = plainText(input.description);
  return {
    "@type": "CollectionPage",
    "@id": `${url}#page`,
    url,
    name: input.name,
    ...(description && { description: excerpt(description, 300) }),
    inLanguage: languageOf(`${input.name} ${description}`),
    image: optionalImage(input.image),
    author: person(input.author.username, input.author.photo),
    datePublished: iso(input.datePublished),
    dateModified: iso(input.dateModified),
    isPartOf: { "@id": WEBSITE_ID },
    publisher: publisherRef,
    mainEntity: {
      "@type": "ItemList",
      name: input.name,
      numberOfItems: input.entries.length,
      itemListOrder: input.ordered
        ? "https://schema.org/ItemListOrderAscending"
        : "https://schema.org/ItemListUnordered",
      itemListElement: input.entries.map((entry, i) => {
        const note = plainText(entry.description);
        return {
          "@type": "ListItem",
          position: i + 1,
          name: entry.title || entry.comicName,
          ...(note && { description: excerpt(note, 300) }),
          ...(entry.comicId && { url: absoluteUrl(`/comics/${entry.comicId}`) }),
          item: {
            "@type": input.itemType ?? (entry.issueNumber ? "ComicIssue" : "ComicSeries"),
            name: entry.comicName,
            ...(entry.issueNumber && { issueNumber: entry.issueNumber }),
            ...(entry.publisher && {
              publisher: { "@type": "Organization", name: publisherName(entry.publisher) },
            }),
            image: optionalImage(entry.image),
            ...(entry.comicId && { url: absoluteUrl(`/comics/${entry.comicId}`) }),
          },
        };
      }),
    },
  };
}

/**
 * A post or book-club thought: Google's DiscussionForumPosting, the type for
 * community and forum content. Spoiler thoughts keep their text out.
 */
export function forumPost(input: {
  path: string;
  headline?: string | null;
  html: string;
  spoiler?: boolean;
  author: { username: string; photo?: string | null };
  datePublished: Date | string;
  dateModified?: Date | string;
  image?: string | null;
  comments?: number;
  likes?: number;
  about?: { name: string; path: string };
}): Json {
  const url = absoluteUrl(input.path);
  const text = input.spoiler ? "" : plainText(input.html);
  return {
    "@type": "DiscussionForumPosting",
    "@id": `${url}#post`,
    url,
    mainEntityOfPage: url,
    ...(input.headline && { headline: excerpt(input.headline, 110) }),
    ...(text ? { text: excerpt(text, 5000) } : { text: "Contains spoilers." }),
    inLanguage: languageOf(`${input.headline ?? ""} ${text}`),
    author: person(input.author.username, input.author.photo),
    datePublished: iso(input.datePublished),
    dateModified: iso(input.dateModified),
    image: optionalImage(input.image),
    ...(input.comments !== undefined && { commentCount: input.comments }),
    ...(input.likes !== undefined && {
      interactionStatistic: {
        "@type": "InteractionCounter",
        interactionType: "https://schema.org/LikeAction",
        userInteractionCount: input.likes,
      },
    }),
    ...(input.about && {
      about: { "@type": "ComicSeries", name: input.about.name, url: absoluteUrl(input.about.path) },
    }),
    isPartOf: { "@id": WEBSITE_ID },
  };
}
