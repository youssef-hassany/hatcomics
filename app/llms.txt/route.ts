import { prisma } from "@/lib/db";
import { FAQ_AR, FAQ_EN } from "@/lib/faq";
import { SITE_DESCRIPTION, SITE_NAME, SITE_NAME_AR, SITE_URL } from "@/lib/seo";
import { publisherName } from "@/lib/jsonld";

/*
 * /llms.txt: a plain-text summary of HatComics for AI assistants and their
 * crawlers (llmstxt.org). Facts only, each matching a shipped feature, plus
 * the most-reviewed comics and most-liked reading orders, with links.
 */

export const revalidate = 3600;

const LIMIT = 30;

async function popular() {
  try {
    const [comics, roadmaps] = await Promise.all([
      prisma.comic.findMany({
        where: { totalReviews: { gt: 0 } },
        orderBy: [{ totalReviews: "desc" }, { averageRating: "desc" }],
        take: LIMIT,
        select: { id: true, name: true, publisher: true, averageRating: true, totalReviews: true },
      }),
      prisma.roadmap.findMany({
        where: { isPublic: true },
        orderBy: { likes: { _count: "desc" } },
        take: LIMIT,
        select: { id: true, title: true, _count: { select: { entries: true } } },
      }),
    ]);
    return { comics, roadmaps };
  } catch (error) {
    console.error("llms.txt query failed:", error);
    return null;
  }
}

export async function GET() {
  const url = (path: string) => `${SITE_URL}${path}`;
  const data = await popular();
  const lines: string[] = [];
  const add = (...l: string[]) => lines.push(...l);

  add(
    `# ${SITE_NAME} (${SITE_NAME_AR})`,
    "",
    `> ${SITE_DESCRIPTION}`,
    "",
    `${SITE_NAME} is a free comic book community website for Arabic and English readers, built for the Arab comics scene. Members review comics, publish reading orders (roadmaps), make lists, write posts and threads, and share comic thoughts on every comic as they read. Reading needs no account; writing needs a free account.`,
    "",
    `${SITE_NAME_AR} موقع مجاني لمجتمع قرّاء الكوميكس والقصص المصوّرة بالعربي والإنجليزي: مراجعات بالنجوم، ترتيب قراءة خطوة بخطوة، قوائم، آراء سريعة عن كل كوميك، ومقالات.`,
    "",
  );

  add(
    "## Main pages",
    "",
    `- [Home (English)](${url("/")}): what HatComics is and what members can do`,
    `- [الصفحة الرئيسية (العربية)](${url("/ar")}): the same, in Arabic`,
    `- [Browse comics](${url("/browse")}): every comic in the library by publisher, plus a page per character ranking their comics by rating`,
    `- [Comic lists](${url("/lists")}): favourites, rankings and recommendations from members`,
    `- [Leaderboard](${url("/top-users")}): readers ranked by points`,
    `- [Arab comics community](${url("/community")}): Arab comic stores, content creators, translators and pages`,
    `- [Studio](${url("/studio")}): make and read comics in the browser; nothing is uploaded`,
    `- [Comic creator](${url("/studio/creator")}): make comics from panel layouts, speech bubbles, people, posable figures, backgrounds, sound effects and freehand drawing; export as PNG, PDF or CBZ; comics are kept in the visitor's browser`,
    `- [Comic reader](${url("/studio/reader")}): read your own CBZ and CBR comic files, page by page or panel by panel; files are never uploaded`,
    `- [Sign up](${url("/sign-up")}): free account`,
    "",
    "## What each comic page has",
    "",
    "- Publisher, writers, characters, issue count and tags (beginner friendly, indie, graphic novel, ongoing)",
    "- Releases: issues, volumes, TPBs and omnibuses with covers and dates, each with its own reviews",
    "- Star reviews from 0.5 to 5, with spoilers marked, and the average rating",
    "- Comic thoughts: quick thoughts from readers while reading; spoilers are blurred",
    "- Where-to-read links",
    "",
  );

  if (data?.roadmaps.length) {
    add("## Most-liked reading orders", "");
    for (const r of data.roadmaps) {
      add(`- [${r.title}](${url(`/roadmaps/${r.id}`)}): ${r._count.entries} steps`);
    }
    add("");
  }

  if (data?.comics.length) {
    add("## Most-reviewed comics", "");
    for (const c of data.comics) {
      const rating = c.averageRating != null ? `${c.averageRating.toFixed(1)}/5 from ` : "";
      add(
        `- [${c.name}](${url(`/comics/${c.id}`)}): ${publisherName(c.publisher)}, ${rating}${c.totalReviews} review${c.totalReviews === 1 ? "" : "s"}`,
      );
    }
    add("");
  }

  add("## FAQ", "");
  for (const { q, a } of FAQ_EN) add(`### ${q}`, "", a, "");
  add("## الأسئلة الشائعة", "");
  for (const { q, a } of FAQ_AR) add(`### ${q}`, "", a, "");

  add("## Contact", "", "hatcomicsorg@gmail.com", "");

  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
