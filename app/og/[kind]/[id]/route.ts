import { renderCard } from "@/lib/og/render";
import { imageResponse, siteCardResponse } from "@/lib/og/site";
import { shareLoaders, type ShareKind } from "@/lib/share";

// Recently rendered cards, so repeat requests (several apps unfurling the
// same link) skip the database and the render. Keyed with ?v=, so an edit
// gets a fresh card.
const MAX_CACHED = 200;
const cache = new Map<string, Buffer>();

function remember(key: string, data: Buffer) {
  cache.delete(key);
  cache.set(key, data);
  if (cache.size > MAX_CACHED) cache.delete(cache.keys().next().value!);
}

// Share card for one piece of content, e.g. /og/review/<id>.
// Unknown content, drafts and render failures fall back to the site card.
export async function GET(
  req: Request,
  { params }: { params: Promise<{ kind: string; id: string }> },
) {
  const { kind, id } = await params;
  const load = shareLoaders[kind as ShareKind];
  const key = `${kind}/${id}?${new URL(req.url).searchParams.get("v") ?? ""}`;

  const hit = cache.get(key);
  if (hit) {
    remember(key, hit); // mark as recently used
    return imageResponse(hit);
  }

  try {
    const share = load ? await load(id) : null;
    if (share?.card) {
      const data = await renderCard(share.card);
      remember(key, data);
      return imageResponse(data);
    }
  } catch (error) {
    console.error(`Share card failed for ${kind}/${id}:`, error);
  }
  return siteCardResponse(3600);
}
