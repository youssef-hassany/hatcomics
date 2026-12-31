// What the drawers offer. An item is a small plain description, so it can be
// dragged onto the page; `buildItem` turns it into elements.
import { artFor, loadArt, type Look } from "./art";
import { propCategory } from "./catalog";
import type { ComicElement, BalloonKind, Build, EffectId, FigureElement, SceneId, SceneTime } from "./types";
import { makeBalloon, makeCharacter, makeEffect, makeFigure, makeImage, makeMock, makeProp, makeScene, makeText, nextSpeaker, type Spot } from "./make";

export type LibraryItem =
  | { kind: "balloon"; id: BalloonKind; text?: string }
  | { kind: "sound"; style: string; text: string }
  | { kind: "scene"; id: SceneId; time: SceneTime }
  | { kind: "effect"; id: EffectId }
  | { kind: "prop"; id: string }
  | { kind: "character"; look: Look; castId?: string }
  | { kind: "figure"; pose: string; build: Build; outfit: FigureElement["outfit"]; head?: FigureElement["head"]; colors?: Record<string, string>; guide?: boolean }
  | { kind: "mock"; build: Build; yaw: number; pitch: number }
  | { kind: "image"; fileId: string; width: number; height: number }
  | { kind: "starter"; id: string }
  | { kind: "panel"; shape: "box" | "slant" | "burst" | "round" | "cut" };

export const DRAG_TYPE = "application/x-hatcomics-item";

/** Fetch the artwork an item is drawn with, so it can be sized properly. */
export async function itemArt(item: LibraryItem): Promise<void> {
  if (item.kind === "character") await loadArt(item.look.kit === "head" ? "heads" : "people");
  else if (item.kind === "figure" && item.outfit !== "mannequin") await loadArt("people");
  else if (item.kind === "prop") {
    const c = propCategory(item.id);
    if (c) await loadArt(`props-${c}`);
  } else if (item.kind === "starter") await Promise.all([loadArt("people"), loadArt("heads")]);
}

/** Elements for an item. Starters and panels change the page itself and are handled by the store. */
export function buildItem(item: LibraryItem, spot: Spot, speaker?: ComicElement | null): ComicElement | null {
  switch (item.kind) {
    case "balloon":
      return makeBalloon(spot, item.id, speaker === undefined ? nextSpeaker(spot) : speaker, item.text);
    case "sound":
      return makeText(spot, item.style, item.text);
    case "scene":
      return makeScene(spot, item.id, item.time);
    case "effect":
      return makeEffect(spot, item.id);
    case "prop":
      return makeProp(spot, item.id);
    case "character":
      return makeCharacter(spot, item.look, item.castId);
    case "figure":
      return { ...makeFigure(spot, item.pose, item.build, item.outfit, { head: item.head, colors: item.colors }), guide: !!item.guide };
    case "mock":
      return makeMock(spot, item.build, item.yaw, item.pitch);
    case "image":
      return makeImage(spot, item.fileId, item);
    default:
      return null;
  }
}

export { artFor };
