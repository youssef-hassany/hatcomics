import "server-only";
import path from "node:path";
import { readFile } from "node:fs/promises";
import { renderSiteCard } from "@/lib/og/render";

/** The landing page's share card. Static content, so render it once per process. */
let siteCard: Promise<Buffer> | null = null;

function renderOnce() {
  siteCard ??= renderSiteCard({
    headline: ["Find your next comic.", "Talk about the last one."],
    arabic: "هات كوميكس · مجتمع الكوميكس العربي",
    features: ["Reviews", "Reading roadmaps", "Lists", "Comic thoughts", "Posts & threads"],
    covers: ["/ultimate-spider-man.webp", "/batman-year-one.jpg", "/spawn.jpg"],
  }).catch((error) => {
    siteCard = null; // let the next request retry
    throw error;
  });
  return siteCard;
}

export const imageResponse = (data: Buffer, maxAge = 86400, type = "image/jpeg") =>
  new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": type,
      // URLs carry ?v=<updatedAt>, so a long cache is safe.
      "Cache-Control": `public, max-age=${maxAge}, s-maxage=${maxAge}, stale-while-revalidate=604800`,
    },
  });

/**
 * Site card as a response. If rendering fails (e.g. the server's text
 * renderer is broken), serve the plain logo so link previews still work.
 */
export async function siteCardResponse(maxAge = 604800) {
  try {
    return imageResponse(await renderOnce(), maxAge);
  } catch (error) {
    console.error("Site share card failed, serving the logo:", error);
    const logo = await readFile(path.join(process.cwd(), "public/hatcomics.png"));
    return imageResponse(logo, 600, "image/png");
  }
}
