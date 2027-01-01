import type { NextRequest } from "next/server";
import { imageResponse, siteCardResponse } from "@/lib/og/site";
import { renderStatsCard } from "@/lib/og/stats-card";
import { parsePeriod } from "@/lib/reading-stats";
import { getReadingStats } from "@/services/reading-stats.service";

/**
 * Picture of someone's reading stats: /og/stats/<username>?from=2026-01&to=2026-12.
 * Add shape=tall for the full picture people save; without it, the link preview.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const query = req.nextUrl.searchParams;
  try {
    const period = parsePeriod(query.get("from"), query.get("to"));
    const found = await getReadingStats(username, period);
    if (found) {
      const { fullname, username } = found.user;
      const shape = query.get("shape") === "tall" ? "tall" : "wide";
      const data = await renderStatsCard({ fullname, username, period, stats: found.stats }, shape);
      // ?v= changes with the stats, so only pictures asked for with it may be kept for long
      return imageResponse(data, query.has("v") ? 86400 : 300);
    }
  } catch (error) {
    console.error(`Stats picture failed for ${username}:`, error);
  }
  return siteCardResponse(300);
}
