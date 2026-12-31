// What things on the page are called, for people.
import { balloonChoice } from "./balloons";
import { propLabel } from "./catalog";
import { effectChoice } from "./effects";
import { SCENES } from "./scenes";
import { plainText } from "./text";
import type { ComicElement } from "./types";

const PLAIN: Partial<Record<ComicElement["type"], string>> = {
  panel: "Panel",
  rectangle: "Rectangle",
  ellipse: "Circle",
  diamond: "Diamond",
  line: "Line",
  arrow: "Arrow",
  freedraw: "Brush stroke",
  text: "Lettering",
  image: "Photo",
  figure: "Posable figure",
  mock: "Head mock-up",
};

export function nameOf(el: ComicElement): string {
  switch (el.type) {
    case "balloon":
      return balloonChoice(el.balloon).label;
    case "character":
      return el.kit === "head" ? "Portrait" : "Person";
    case "drawing":
      return propLabel(el.asset);
    case "scene":
      return SCENES.find((s) => s.id === el.scene)?.label ?? "Background";
    case "effect":
      return effectChoice(el.effect).label;
    case "line":
      return el.polygon ? "Shape" : "Line";
    default:
      return PLAIN[el.type] ?? el.type;
  }
}

/** The name and the words in it, to tell bubbles apart. */
export function describe(el: ComicElement): string {
  const words = el.type === "balloon" || el.type === "text" ? plainText(el.text) : "";
  return words ? `${nameOf(el)}: ${words.length > 34 ? `${words.slice(0, 33)}…` : words}` : nameOf(el);
}
