import { PenTool } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { HalftoneSection, display } from "@/components/ui/comic";
import CreatorHome from "@/components/studio/creator/CreatorHome";
import { sectionMetadata } from "@/lib/seo";
import { EXPRESSIONS } from "@/lib/studio/creator/art";
import { BALLOONS } from "@/lib/studio/creator/balloons";
import { PROP_CATEGORIES } from "@/lib/studio/creator/catalog";
import { EFFECTS } from "@/lib/studio/creator/effects";
import { POSES } from "@/lib/studio/creator/figure";
import { SCENES } from "@/lib/studio/creator/scenes";
import { STARTERS } from "@/lib/studio/creator/starters";

export const metadata = sectionMetadata("studio-creator");

const drawings = PROP_CATEGORIES.reduce((n, c) => n + c.items.length, 0);

const INSIDE = [
  `Bubbles: ${BALLOONS.length} kinds, for talking, thinking, shouting, whispering, narrating and notes. They size themselves to the words, and the tail stays on whoever is talking when you move them.`,
  `People: change the pose, hair, clothes and colours, and pick one of ${EXPRESSIONS.length} feelings with a tap.`,
  `Posable figures: ${POSES.length} poses to start from. Pull a hand and the elbow follows.`,
  "Head mock-ups of a man, a woman and a child that turn to any angle, to draw your own character over.",
  `Ready-made scenes: ${STARTERS.length} panels already filled in, like two people talking, a phone call or a landing hero. Change the words and it's yours.`,
  `Backgrounds: ${SCENES.length} places, by day, sunset or night, and ${EFFECTS.length - 1} effects such as speed lines, rain and explosions.`,
  `${drawings} drawings of animals, food, vehicles and things. Every colour in them can be changed.`,
  "Panels: pick a layout, cut a panel at any angle, or drag the gap between two.",
  "Drawing: brushes that steady your hand, neat shapes from rough ones, a mirror for faces, and a paint bucket that fills whatever your lines close in.",
  "Photos turned into comic art, ink, halftone, or lines to trace.",
  "Arabic and English lettering, and pages that read right to left.",
  "Everything on a page is plain JSON you can see, copy and edit. Excalidraw drawings can be pasted in.",
];

const CREDITS = [
  { what: "People", name: "Open Peeps", by: "Pablo Stanley", href: "https://www.openpeeps.com", licence: "CC0 1.0", licenceHref: "https://creativecommons.org/publicdomain/zero/1.0/" },
  { what: "Portraits", name: "Lorelei", by: "Lisa Wischofsky", href: "https://www.figma.com/community/file/1198749693280469639", licence: "CC0 1.0", licenceHref: "https://creativecommons.org/publicdomain/zero/1.0/" },
  { what: "Hands", name: "Notionists", by: "Zoish", href: "https://heyzoish.gumroad.com/l/notionists", licence: "CC0 1.0", licenceHref: "https://creativecommons.org/publicdomain/zero/1.0/" },
  { what: "Drawings", name: "Noto Emoji", by: "Google", href: "https://github.com/googlefonts/noto-emoji", licence: "Apache 2.0", licenceHref: "https://www.apache.org/licenses/LICENSE-2.0" },
];

export default function CreatorPage() {
  return (
    <>
      <PageHeader Icon={PenTool} title="Comic creator" description="Demo: put a comic together from ready-made pieces, draw your own, or mix the two. Comics are saved in this browser, not on our servers." width="6xl" />
      <HalftoneSection variant="paper" width="6xl" className="py-14">
        <CreatorHome />
        <div className="mt-16 grid gap-10 lg:grid-cols-[1.6fr_1fr]">
          <div>
            <h2 className={`${display.className} mb-3 text-3xl tracking-wide`}>What&rsquo;s inside</h2>
            <ul className="list-disc space-y-2 pl-5 text-lg font-medium text-zinc-800">
              {INSIDE.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className={`${display.className} mb-3 text-3xl tracking-wide`}>Artwork credits</h2>
            <ul className="space-y-2 text-base font-medium text-zinc-800">
              {CREDITS.map((c) => (
                <li key={c.name}>
                  {c.what}:{" "}
                  <a href={c.href} target="_blank" rel="noopener noreferrer" className="underline">
                    {c.name}
                  </a>{" "}
                  by {c.by} (
                  <a href={c.licenceHref} target="_blank" rel="noopener noreferrer" className="underline">
                    {c.licence}
                  </a>
                  )
                </li>
              ))}
            </ul>
            <p className="mt-3 text-base font-medium text-zinc-800">The drawings were recoloured, taken apart and re-inked for the creator. Element fields follow Excalidraw&rsquo;s open format.</p>
          </div>
        </div>
      </HalftoneSection>
    </>
  );
}
