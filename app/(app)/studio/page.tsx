import { Clapperboard } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { HalftoneSection, display } from "@/components/ui/comic";
import StudioOpener from "@/components/studio/StudioOpener";
import { MAX_RAR_MB } from "@/lib/studio/limits";

const FEATURES = [
  `This is a demo. CBZ files open at any size: pages are read from the file one at a time. CBR files are limited to ${MAX_RAR_MB} MB (about one issue), because they still have to be unpacked whole.`,
  "Reads CBZ and CBR files (RAR4 and RAR5), even when the extension is wrong.",
  "Pages in JPG, PNG, WebP, GIF or AVIF, shown in file-name order.",
  "Panel-by-panel mode: panels are found automatically from the gutters, and the view glides from one to the next with the rest of the page dimmed.",
  "If a page's panels are found wrong, draw, move, resize or delete them yourself. Your fixes are saved on this device for that file.",
  "Fit the page to the screen or to its width, and switch to right-to-left for manga (panel order flips too).",
  "Jump to any page from the page grid (small thumbnails, made as you scroll) or the slider at the bottom.",
  "Reopening the same file on this device starts on the page you stopped at.",
];

const KEYS: [string, string][] = [
  ["← →", "Next / previous page or panel"],
  ["Space", "Next page (scrolls first in fit-width)"],
  ["Home / End", "First / last page"],
  ["P", "Panel-by-panel on / off"],
  ["G", "Page grid"],
  ["F", "Full screen"],
  ["Esc", "Close the reader"],
];

export default function StudioPage() {
  return (
    <>
      <PageHeader
        Icon={Clapperboard}
        title="HatComics Studio"
        description="Demo: open a comic file from your device and read it here. The file is unpacked in your browser and never uploaded."
        width="5xl"
      />

      <HalftoneSection variant="paper" width="5xl" className="py-14">
        <StudioOpener />

        <div className="mt-14 grid gap-10 md:grid-cols-2">
          <div>
            <h2 className={`${display.className} mb-3 text-3xl tracking-wide`}>What the reader does</h2>
            <ul className="list-disc space-y-2 pl-5 text-lg font-medium text-zinc-800">
              {FEATURES.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className={`${display.className} mb-3 text-3xl tracking-wide`}>Keyboard &amp; touch</h2>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-lg font-medium text-zinc-800">
              {KEYS.map(([k, v]) => (
                <div key={k} className="contents">
                  <dt>
                    <kbd className="border-2 border-black bg-white px-2 py-0.5 text-base font-bold">{k}</kbd>
                  </dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-lg font-medium text-zinc-800">
              On a phone, swipe to turn the page, or tap the left and right edges. Tap the middle to hide the bars.
            </p>
          </div>
        </div>
      </HalftoneSection>
    </>
  );
}
