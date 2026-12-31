"use client";

import { useEffect, useMemo, useRef, type ComponentType } from "react";
import {
  Files,
  ImageIcon,
  MessageCircle,
  Mountain,
  PanelsTopLeft,
  PersonStanding,
  Sparkles,
  Squirrel,
  Users,
  WandSparkles,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { cn, display, halftone } from "@/components/ui/comic";
import { panelsOf } from "@/lib/studio/creator/elements";
import { readingOrder } from "@/lib/studio/creator/page-ops";
import { TAP, TOUCH } from "@/lib/studio/creator/screen";
import { pageOf, setDrawer, targetPanel, useCreator, type DrawerId } from "@/lib/studio/creator/store";
import { PagesDrawer, PanelsDrawer } from "./drawers/Layout";
import { BubblesDrawer, EffectsDrawer, MocksDrawer, PhotosDrawer, PropsDrawer, ScenesDrawer, SoundsDrawer, StartersDrawer } from "./drawers/Library";
import { PeopleDrawer } from "./drawers/People";
import { focusRing } from "./controls";

type Entry = { id: DrawerId; label: string; title: string; Icon: LucideIcon; Body: ComponentType; adds: boolean };

const DRAWERS: Entry[] = [
  { id: "pages", label: "Pages", title: "Pages", Icon: Files, Body: PagesDrawer, adds: false },
  { id: "panels", label: "Panels", title: "Panels", Icon: PanelsTopLeft, Body: PanelsDrawer, adds: false },
  { id: "starters", label: "Ready-made", title: "Ready-made scenes", Icon: WandSparkles, Body: StartersDrawer, adds: true },
  { id: "people", label: "People", title: "People", Icon: Users, Body: PeopleDrawer, adds: true },
  { id: "bubbles", label: "Bubbles", title: "Bubbles and notes", Icon: MessageCircle, Body: BubblesDrawer, adds: true },
  { id: "sounds", label: "Sounds", title: "Sounds and titles", Icon: Zap, Body: SoundsDrawer, adds: true },
  { id: "scenes", label: "Places", title: "Backgrounds", Icon: Mountain, Body: ScenesDrawer, adds: true },
  { id: "props", label: "Drawings", title: "Drawings", Icon: Squirrel, Body: PropsDrawer, adds: true },
  { id: "effects", label: "Effects", title: "Effects", Icon: Sparkles, Body: EffectsDrawer, adds: true },
  { id: "photos", label: "Photos", title: "Photos", Icon: ImageIcon, Body: PhotosDrawer, adds: true },
  { id: "mocks", label: "Mock-ups", title: "Mock-ups to draw over", Icon: PersonStanding, Body: MocksDrawer, adds: true },
];

/** The library's sections: down the left side, or along the bottom on phones. */
export function Rail() {
  const drawer = useCreator((s) => s.drawer);
  return (
    <nav aria-label="Library" className="flex shrink-0 gap-0.5 overflow-auto border-zinc-800 bg-black [scrollbar-width:none] max-md:border-t-2 max-md:px-1 max-md:pb-[env(safe-area-inset-bottom)] md:w-[78px] md:flex-col md:border-r-2 md:py-1">
      {DRAWERS.map(({ id, label, Icon }) => (
        <button
          key={id}
          type="button"
          aria-pressed={drawer === id}
          onClick={() => setDrawer(drawer === id ? null : id)}
          className={cn(
            "flex shrink-0 cursor-pointer flex-col items-center justify-center gap-1 text-[11px] font-bold leading-none transition-colors motion-reduce:transition-none whitespace-nowrap max-md:h-13 max-md:min-w-16 max-md:grow max-md:px-1.5 md:h-14 md:w-full",
            "focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-[3px] focus-visible:outline-yellow-300",
            drawer === id ? "bg-yellow-300 text-black" : "text-zinc-300 hover:bg-zinc-800 hover:text-white"
          )}
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
          {label}
        </button>
      ))}
    </nav>
  );
}

/** Which panel a click adds to. Other panels are picked by clicking them on the page. */
function Target() {
  const page = useCreator(pageOf);
  const active = useCreator((s) => s.activePanel);
  const rtl = useCreator((s) => s.comic?.direction === "rtl");
  const text = useMemo(() => {
    const panels = readingOrder(panelsOf(page), rtl);
    if (!panels.length) return "Goes on the page. Add panels to frame it.";
    const target = targetPanel();
    const n = panels.findIndex((p) => p.id === target?.id) + 1;
    return `Goes in panel ${n || 1}. ${TAP} another panel to switch${TOUCH ? "" : ", or drag it there"}.`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, active, rtl]);
  return <p className="border-b-2 border-zinc-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-zinc-800">{text}</p>;
}

/** The open section of the library. */
export function Drawer() {
  const id = useCreator((s) => s.drawer);
  const entry = DRAWERS.find((d) => d.id === id);
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    scroller.current?.scrollTo(0, 0);
  }, [id]);
  if (!entry) return null;
  const { Body } = entry;
  return (
    <section
      aria-label={entry.title}
      className={cn(
        "flex min-h-0 flex-col bg-zinc-100 text-black",
        "max-md:absolute max-md:inset-x-0 max-md:bottom-0 max-md:z-30 max-md:max-h-[62%] [@media(height<30rem)]:max-md:max-h-[85%] max-md:border-t-4 max-md:border-black max-md:shadow-[0_-4px_0_0_#ea580c]",
        "md:w-[292px] md:shrink-0 md:border-r-4 md:border-black"
      )}
    >
      <header className="flex shrink-0 items-center justify-between gap-2 border-b-4 border-black bg-yellow-300 py-1.5 pl-3.5 pr-2">
        <h2 className={cn(display.className, "text-2xl leading-none tracking-wide")}>{entry.title}</h2>
        <button type="button" aria-label="Close" onClick={() => setDrawer(null)} className={cn("cursor-pointer p-1.5", focusRing)}>
          <X className="h-5 w-5" strokeWidth={3} />
        </button>
      </header>
      {entry.adds && <Target />}
      <div ref={scroller} className="@container min-h-0 flex-1 overflow-y-auto overscroll-contain pb-6 scrollbar-orange" style={halftone("rgba(0,0,0,0.06)", 12)}>
        <Body />
      </div>
    </section>
  );
}
