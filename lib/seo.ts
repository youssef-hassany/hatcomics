import type { Metadata } from "next";

export const SITE_URL = (
  process.env.NEXT_PUBLIC_BASE_URL || "https://hat-comics.com"
).replace(/\/$/, "");
export const SITE_NAME = "HatComics";
export const SITE_NAME_AR = "هات كوميكس";

/** Used when a page has nothing more specific to say. */
export const SITE_DESCRIPTION =
  "HatComics (هات كوميكس): comic pages with release lists, star reviews, reading-order roadmaps, lists, comic thoughts and posts, in Arabic or English.";

/** Share card for pages without their own (rendered by app/og/route.ts). */
export const DEFAULT_OG_IMAGE = "/og";
export const OG_SIZE = { width: 1200, height: 630 };

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  "#39": "'",
};

/** Rich-text HTML → readable plain text (block tags become spaces). */
export function plainText(html: string | null | undefined): string {
  if (!html) return "";
  return html
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<\/?(p|div|br|li|h[1-6]|blockquote|ul|ol)[^>]*>/gi, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/&(#?\w+);/g, (m, e: string) => {
      if (ENTITIES[e]) return ENTITIES[e];
      if (e.startsWith("#")) {
        const code = e[1] === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
        return Number.isFinite(code) ? String.fromCodePoint(code) : m;
      }
      return m;
    })
    .replace(/\s+/g, " ")
    .trim();
}

/** Shorten to `max` characters at a word boundary, adding "…" when cut. */
export function excerpt(text: string, max = 160): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,.;:،-]+$/, "")}…`;
}

/**
 * "ar" when most letters in the text are Arabic, else "en". Members write in
 * either; this tells search engines which language a page is in.
 */
export function languageOf(text: string | null | undefined): "ar" | "en" {
  if (!text) return "en";
  const arabic = text.match(/[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/g)?.length ?? 0;
  const latin = text.match(/[A-Za-z]/g)?.length ?? 0;
  return arabic > latin ? "ar" : "en";
}

/** First <img src> in rich-text HTML, if any. */
export function firstImage(html: string | null | undefined): string | null {
  const match = html?.match(/<img[^>]+src=["']([^"']+)["']/i);
  return match?.[1] ?? null;
}

/** "<title> | HatComics". Built here, not with a title template: templates
 * only reach one level down, and section layouts would cut them off. */
export const fullTitle = (title: string) => `${title} | ${SITE_NAME}`;

type PageMetaInput = {
  /** Page title, without the site name. */
  title: string;
  description: string;
  /** Path from the site root, e.g. "/reviews/abc". Becomes the canonical URL. */
  path: string;
  /** Share image path or URL. Defaults to the site card. */
  image?: string;
  imageAlt?: string;
  type?: "website" | "article" | "profile";
  publishedTime?: Date;
  modifiedTime?: Date;
  authors?: string[];
  /** Keep the page out of search results (private, drafts, forms). */
  noIndex?: boolean;
  /** Language of the page's main content. */
  lang?: "ar" | "en";
};

/**
 * Full metadata for one page. Child metadata replaces the parent's
 * openGraph/twitter objects wholesale, so every field is set here.
 */
export function pageMetadata({
  title,
  description,
  path,
  image = DEFAULT_OG_IMAGE,
  imageAlt,
  type = "website",
  publishedTime,
  modifiedTime,
  authors,
  noIndex,
  lang = "en",
}: PageMetaInput): Metadata {
  const images = [{ url: image, ...OG_SIZE, alt: imageAlt ?? title }];
  return {
    title: { absolute: fullTitle(title) },
    description,
    alternates: { canonical: path },
    ...(noIndex && { robots: { index: false, follow: false } }),
    openGraph: {
      title,
      description,
      url: path,
      siteName: SITE_NAME,
      locale: lang === "ar" ? "ar_EG" : "en_US",
      alternateLocale: [lang === "ar" ? "en_US" : "ar_EG"],
      images,
      ...(type === "article"
        ? {
            type: "article",
            publishedTime: publishedTime?.toISOString(),
            modifiedTime: modifiedTime?.toISOString(),
            authors,
          }
        : { type }),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}

/** Metadata for a page that should never appear in search results. */
export const privatePage = (title: string): Metadata => ({
  title: { absolute: fullTitle(title) },
  robots: { index: false, follow: false },
});

/** Pages that list content; shared by their metadata and their share cards. */
export const SECTIONS = {
  comics: {
    path: "/comics",
    title: "Comics",
    label: "Comic library",
    description:
      "Browse the HatComics library: comic pages with publisher, writers, characters, issue count, release lists and the community's average rating.",
  },
  reviews: {
    path: "/reviews",
    title: "Comic reviews",
    label: "Reviews",
    description:
      "Comic reviews from HatComics readers, rated out of 5 stars (half stars count), with spoilers marked.",
  },
  roadmaps: {
    path: "/roadmaps",
    title: "Reading roadmaps",
    label: "Roadmaps",
    description:
      "Step-by-step comic reading orders, each stop with a note on why it's there. Find where to start with a character or a series.",
  },
  lists: {
    path: "/lists",
    title: "Comic lists",
    label: "Lists",
    description:
      "Comic lists from HatComics readers: favourites, tier lists (rankings with a top-3 podium) and step-by-step reading roadmaps.",
  },
  posts: {
    path: "/posts",
    title: "Posts & threads",
    label: "Posts",
    description:
      "Comic thoughts from every comic, plus articles and multi-part threads about comics, written by the HatComics community.",
  },
  "comic-thoughts": {
    path: "/comic-thoughts",
    title: "Comic thoughts",
    label: "Comic thoughts",
    description:
      "Quick thoughts from readers while they read: every comic on HatComics has its own comic thoughts page, with spoilers blurred until tapped.",
  },
  "top-users": {
    path: "/top-users",
    title: "Top readers",
    label: "Leaderboard",
    description:
      "The HatComics leaderboard: readers ranked by the points they earn for reviews, posts, roadmaps and comic thoughts.",
  },
  community: {
    path: "/community",
    title: "Arab comics community",
    label: "Community",
    description:
      "Comic stores, content creators, translators and pages from the Arab comics scene, collected by HatComics.",
  },
  studio: {
    path: "/studio",
    title: "Studio: make and read comics in your browser",
    label: "Studio",
    description:
      "Demo: make a comic with ready-made people, speech bubbles, panel layouts and backgrounds, or open your own CBZ and CBR files and read them panel by panel. Everything stays in your browser.",
  },
  "studio-creator": {
    path: "/studio/creator",
    title: "Comic creator: make a comic online, no drawing needed",
    label: "Comic creator",
    description:
      "Demo: make comics in the browser with panel layouts, speech bubbles that point at whoever is talking, people with 16 expressions, posable figures, head mock-ups to draw over, backgrounds and sound effects. Export as PNG, PDF or CBZ.",
  },
  "studio-reader": {
    path: "/studio/reader",
    title: "Read CBZ & CBR comics in your browser",
    label: "Comic reader",
    description:
      "Demo: read your own CBZ (any size) and CBR (up to 100 MB) comic files in the browser, page by page or panel by panel with automatic panel detection. Manga right-to-left mode, page grid, and it remembers your page. Files are never uploaded.",
  },
  browse: {
    path: "/browse",
    title: "Browse comics by publisher and character",
    label: "Browse",
    description:
      "Every comic in the HatComics library, by publisher and by character, with readers' ratings and review counts. Open any comic for its releases, reviews and comic thoughts.",
  },
  about: {
    path: "/about",
    title: "About",
    label: "About",
    description:
      "What HatComics is, who runs it, and its privacy policy and terms of use.",
  },
} as const;

export type SectionKey = keyof typeof SECTIONS;

export const sectionMetadata = (key: SectionKey): Metadata => {
  const s = SECTIONS[key];
  return pageMetadata({
    title: s.title,
    description: s.description,
    path: s.path,
    image: `/og/section/${key}`,
  });
};
