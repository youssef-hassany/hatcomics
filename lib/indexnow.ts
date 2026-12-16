import "server-only";
import { after } from "next/server";
import { SITE_URL } from "@/lib/seo";

/*
 * IndexNow: tells Bing (which feeds ChatGPT search, Copilot and DuckDuckGo),
 * Yandex and others about a new or changed public page right away, instead
 * of waiting for the next crawl. Needs INDEXNOW_KEY (any 8-128 letters,
 * digits or dashes); the key is served at /indexnow-key.txt to prove we own
 * the site. Runs after the response is sent and never throws.
 */

export function announce(...paths: string[]) {
  const key = process.env.INDEXNOW_KEY;
  if (!key || process.env.NODE_ENV !== "production" || paths.length === 0) return;

  after(async () => {
    try {
      const res = await fetch("https://api.indexnow.org/indexnow", {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify({
          host: new URL(SITE_URL).host,
          key,
          keyLocation: `${SITE_URL}/indexnow-key.txt`,
          urlList: paths.map((p) => `${SITE_URL}${p}`),
        }),
      });
      if (!res.ok && res.status !== 202) {
        console.error("IndexNow rejected:", res.status, await res.text());
      }
    } catch (error) {
      console.error("IndexNow failed:", error);
    }
  });
}
