"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Ellipsis,
  LayoutGrid,
  LayoutPanelLeft,
  Music,
  Maximize,
  Minimize,
  MoveHorizontal,
  MoveVertical,
  Sparkles,
  SquarePen,
  X,
} from "lucide-react";
import IconButton from "@/components/ui/IconButton";
import { cn, display } from "@/components/ui/comic";
import type { ComicPage } from "@/lib/studio/types";
import { FULL_PAGE, sortPanels, type Box } from "@/lib/studio/panels";
import { detectPanels } from "@/lib/studio/imageJobs";
import { PageStore } from "@/lib/studio/pageStore";
import { PageLock } from "./PageLock";
import PanelView from "./PanelView";
import PanelEditor from "./PanelEditor";
import PageGrid from "./PageGrid";
import MusicPanel from "./MusicPanel";
import MotionPanel from "./MotionPanel";
import ReaderMenu, { type MenuItem } from "./ReaderMenu";
import PageFlip, { type FlipRect } from "./PageFlip";
import { DEFAULT_MOTION, type Motion } from "@/lib/studio/motion";
import { MusicPlayer, type MusicState } from "@/lib/studio/musicPlayer";

type Fit = "screen" | "width";
type Mode = "page" | "panels";
type Prefs = { fit: Fit; rtl: boolean; mode: Mode; volume: number; musicMood: string | null; motion: Motion };

const PREFS_KEY = "studio:prefs";
const DEFAULT_PREFS: Prefs = { fit: "screen", rtl: false, mode: "page", volume: 0.6, musicMood: null, motion: DEFAULT_MOTION };

function loadPrefs(): Prefs {
  try {
    const saved = JSON.parse(localStorage.getItem(PREFS_KEY) ?? "{}");
    return { ...DEFAULT_PREFS, ...saved, motion: { ...DEFAULT_MOTION, ...saved.motion } };
  } catch {
    return DEFAULT_PREFS;
  }
}

function loadPage(key: string, count: number): number {
  const saved = Number(localStorage.getItem(key));
  return Number.isInteger(saved) && saved > 0 && saved < count ? saved : 0;
}

/** Hand-edited panels, stored per page as [x, y, w, h] to keep localStorage small. */
type Overrides = Record<number, Box[]>;

function loadOverrides(key: string): Overrides {
  try {
    const raw = JSON.parse(localStorage.getItem(key) ?? "{}") as Record<string, number[][]>;
    const out: Overrides = {};
    for (const [page, list] of Object.entries(raw)) {
      if (!Array.isArray(list)) continue;
      out[Number(page)] = list
        .filter((b) => Array.isArray(b) && b.length === 4 && b.every((n) => typeof n === "number"))
        .map(([x, y, w, h]) => ({ x, y, w, h }));
    }
    return out;
  } catch {
    return {};
  }
}

function saveOverrides(key: string, overrides: Overrides) {
  const entries = Object.entries(overrides);
  if (entries.length === 0) return localStorage.removeItem(key);
  const round = (n: number) => Math.round(n * 10000) / 10000;
  const raw = Object.fromEntries(
    entries.map(([page, list]) => [page, list.map((b) => [round(b.x), round(b.y), round(b.w), round(b.h)])])
  );
  localStorage.setItem(key, JSON.stringify(raw));
}

type Props = {
  title: string;
  pages: ComicPage[];
  /** Identifies the file on this device (name + size), for saved page and panels. */
  fileKey: string;
  /** For comics made in the studio: the panels of every page, so none have to be found. */
  panels?: Box[][];
  /** Start with this reading direction instead of the one used last. */
  rtl?: boolean;
  /** Start on this page instead of the one read last. */
  startAt?: number;
  onClose: () => void;
};

/** Full-screen reader for an opened comic archive: page by page, or panel by panel. */
export default function ComicReader({ title, pages, fileKey, panels: known, rtl: startRtl, startAt, onClose }: Props) {
  const progressKey = `studio:page:${fileKey}`;
  const panelsKey = `studio:panels:${fileKey}`;

  const store = useMemo(() => new PageStore(pages), [pages]);
  /** The page image on screen; `index` tells which page it belongs to. */
  const [shown, setShown] = useState<{ index: number; url: string | null } | null>(null);
  const [index, setIndex] = useState(() => startAt ?? loadPage(progressKey, pages.length));
  /** Panel within the page; "last" when coming back from the next page. */
  const [panel, setPanel] = useState<number | "last">(0);
  const [prefs, setPrefs] = useState<Prefs>(() => ({ ...loadPrefs(), ...(startRtl === undefined ? {} : { rtl: startRtl }) }));
  const [detected, setDetected] = useState<Record<number, Box[]>>({});
  const [overrides, setOverrides] = useState<Overrides>(() => loadOverrides(panelsKey));
  const [editing, setEditing] = useState(false);
  const [chrome, setChrome] = useState(true);
  const [grid, setGrid] = useState(false);
  const [music, setMusic] = useState<MusicState | null>(null);
  const [musicOpen, setMusicOpen] = useState(false);
  const [motionOpen, setMotionOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  /** Page mode: the page being turned away, drawn over the next one. */
  const [flip, setFlip] = useState<{ id: number; src: string; clip: FlipRect; page: FlipRect; origin: "left" | "right"; ready: boolean } | null>(null);
  /** Direction of the last page change, for the panel-mode flip. */
  const turnRef = useRef<1 | -1>(1);
  // iPhone Safari can't make a page element full screen.
  const [canFullscreen] = useState(() => typeof document !== "undefined" && document.fullscreenEnabled);
  const playerRef = useRef<MusicPlayer | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);

  const last = pages.length - 1;
  const { fit, rtl, mode } = prefs;
  const panelMode = mode === "panels";

  useEffect(() => () => store.dispose(), [store]);

  // Music stops when the reader closes.
  useEffect(
    () => () => {
      playerRef.current?.dispose();
      playerRef.current = null;
    },
    []
  );

  const player = () => (playerRef.current ??= new MusicPlayer(prefs.volume, setMusic));
  const playMusic = (moodId?: string) => {
    const mood = moodId ?? playerRef.current?.current.mood?.id ?? prefs.musicMood ?? undefined;
    void player().play(mood);
    if (mood) setPrefs((p) => ({ ...p, musicMood: mood }));
  };
  /** Save the page on screen, e.g. "Spider-Man 001 - page 7.jpg". */
  const downloadPage = () => {
    if (!pageUrl) return;
    const ext = pages[index].name.split(".").pop()?.toLowerCase() || "jpg";
    const safeTitle = title.replace(/[\\/:*?"<>|]+/g, " ").trim() || "page";
    const a = document.createElement("a");
    a.href = pageUrl;
    a.download = `${safeTitle} - page ${index + 1}.${ext}`;
    a.click();
  };

  const toggleMusic = () => (music?.playing ? player().pause() : playMusic());

  // Read the current page from the file, then warm up its neighbours so
  // turning the page is instant. Older pages are released by the store.
  useEffect(() => {
    let live = true;
    localStorage.setItem(progressKey, String(index));
    scrollRef.current?.scrollTo({ top: 0, left: 0 });
    store.url(index).then(
      (url) => live && setShown({ index, url }),
      (e) => {
        console.error(`Studio: page ${index + 1} could not be read`, e);
        if (live) setShown({ index, url: null });
      }
    );
    for (const i of [index + 1, index - 1]) {
      if (i < 0 || i >= pages.length) continue;
      store.url(i).then((url) => {
        new Image().src = url;
      }, () => {});
    }
    return () => {
      live = false;
    };
  }, [index, progressKey, store, pages.length]);
  const pageUrl = shown?.index === index ? shown.url : undefined;

  // Find panels for this page and its neighbours, so the next page is ready.
  useEffect(() => {
    if (!panelMode || known) return;
    for (const i of [index, index + 1, index - 1]) {
      const page = pages[i];
      if (!page) continue;
      detectPanels(page).then((boxes) =>
        setDetected((d) => (i in d ? d : { ...d, [i]: boxes }))
      );
    }
  }, [panelMode, index, pages, known]);

  useEffect(() => {
    // A direction that came with the comic isn't the reader's own choice.
    localStorage.setItem(PREFS_KEY, JSON.stringify(startRtl === undefined ? prefs : { ...prefs, rtl: loadPrefs().rtl }));
  }, [prefs, startRtl]);

  useEffect(() => {
    rootRef.current?.focus();
  }, []);

  useEffect(() => {
    const sync = () => setFullscreen(document.fullscreenElement === rootRef.current);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  // Panels for this page in reading order. Null while still being found;
  // a page with no panels is one whole-page step.
  const rawPanels: Box[] | undefined = known?.[index] ?? overrides[index] ?? detected[index];
  const steps = useMemo(
    () => (rawPanels === undefined ? null : rawPanels.length ? sortPanels(rawPanels, rtl) : [FULL_PAGE]),
    [rawPanels, rtl]
  );
  const step = steps ? (panel === "last" ? steps.length - 1 : Math.min(panel, steps.length - 1)) : 0;

  // Panel mode keeps the previous page (and its framing) on screen while the
  // next one is read, so PanelView stays mounted and can transition between them.
  const lastPanelShown = useRef<{ src: string; box: Box } | null>(null);
  if (pageUrl) lastPanelShown.current = { src: pageUrl, box: steps ? steps[step] : FULL_PAGE };
  const panelShown = lastPanelShown.current;

  /**
   * Before a page change: in page mode, snapshot where the current page is
   * drawn so it can turn over like paper once the next page is underneath.
   * Only one-page steps turn; jumps (slider, grid) change instantly.
   */
  const beginTurn = (to: number) => {
    turnRef.current = to >= index ? 1 : -1;
    setFlip(null);
    const img = scrollRef.current?.querySelector("img");
    const box = scrollRef.current;
    const root = rootRef.current;
    if (panelMode || Math.abs(to - index) !== 1 || !prefs.motion.flip || !img?.naturalWidth || !box || !root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rootBox = root.getBoundingClientRect();
    const clipBox = box.getBoundingClientRect();
    const imgBox = img.getBoundingClientRect();
    // object-contain draws the page smaller than the img box; find the drawn part.
    const scale = fit === "screen" ? Math.min(imgBox.width / img.naturalWidth, imgBox.height / img.naturalHeight) : imgBox.width / img.naturalWidth;
    const w = img.naturalWidth * scale;
    const h = img.naturalHeight * scale;
    const left = imgBox.left + (imgBox.width - w) / 2;
    const top = fit === "screen" ? imgBox.top + (imgBox.height - h) / 2 : imgBox.top;
    const forward = to > index;
    setFlip({
      id: Date.now(),
      src: img.currentSrc || img.src,
      clip: { left: clipBox.left - rootBox.left, top: clipBox.top - rootBox.top, width: clipBox.width, height: clipBox.height },
      page: { left: left - clipBox.left, top: top - clipBox.top, width: w, height: h },
      origin: forward !== rtl ? "left" : "right",
      ready: false,
    });
  };

  const goTo = (i: number) => {
    const to = Math.max(0, Math.min(last, i));
    if (to !== index) beginTurn(to);
    setIndex(to);
    setPanel(0);
  };
  const next = () => {
    if (panelMode && steps && step < steps.length - 1) return setPanel(step + 1);
    if (index < last) goTo(index + 1);
  };
  const prev = () => {
    if (panelMode && steps && step > 0) return setPanel(step - 1);
    if (index > 0) {
      beginTurn(index - 1);
      setIndex(index - 1);
      setPanel("last");
    }
  };
  // Screen-side helpers: in right-to-left (manga) mode the left side moves forward.
  const left = rtl ? next : prev;
  const right = rtl ? prev : next;
  const atStart = index === 0 && (!panelMode || step === 0);
  const atEnd = index === last && (!panelMode || !steps || step === steps.length - 1);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else rootRef.current?.requestFullscreen?.().catch(() => {});
  };

  const toggleMode = () => {
    setPrefs((p) => ({ ...p, mode: p.mode === "page" ? "panels" : "page" }));
    setPanel(0);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (editing || e.altKey || e.ctrlKey || e.metaKey) return;
    // The slider handles its own arrows, and Space/Enter press a focused button;
    // turning the page as well would skip two steps.
    const tag = (e.target as HTMLElement).tagName;
    if (tag === "INPUT" || (tag === "BUTTON" && (e.key === " " || e.key === "Enter"))) return;
    const handled = (fn: () => void) => {
      e.preventDefault();
      fn();
    };
    switch (e.key) {
      case "ArrowLeft":
        return handled(left);
      case "ArrowRight":
        return handled(right);
      case "PageDown":
        return handled(next);
      case "PageUp":
        return handled(prev);
      case " ":
        // In fit-width mode, space scrolls the page first, then turns it.
        if (!panelMode && fit === "width") {
          const el = scrollRef.current;
          if (el && el.scrollTop + el.clientHeight < el.scrollHeight - 4) return;
        }
        return handled(e.shiftKey ? prev : next);
      case "Home":
        return handled(() => goTo(0));
      case "End":
        return handled(() => goTo(last));
      case "p":
        return handled(toggleMode);
      case "f":
        return handled(toggleFullscreen);
      case "m":
        return handled(toggleMusic);
      case "d":
        return handled(downloadPage);
      case "g":
        return handled(() => setGrid((g) => !g));
      case "Escape":
        // Fullscreen handles its own Escape.
        if (document.fullscreenElement) return;
        if (musicOpen) return handled(() => setMusicOpen(false));
        if (motionOpen) return handled(() => setMotionOpen(false));
        if (menuOpen) return handled(() => setMenuOpen(false));
        return handled(grid ? () => setGrid(false) : onClose);
    }
  };

  // Tap the outer thirds to turn pages, the middle to show/hide the bars.
  const onPageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const { left: x0, width } = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - x0) / width;
    if (x < 1 / 3) left();
    else if (x > 2 / 3) right();
    else setChrome((c) => !c);
  };

  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    touch.current = e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touch.current;
    touch.current = null;
    if (!start) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      // Swiping left drags the next page in from the right, like paper.
      if (dx < 0) right();
      else left();
    }
  };

  const finishEdit = (nextOverrides: Overrides) => {
    setOverrides(nextOverrides);
    saveOverrides(panelsKey, nextOverrides);
    setPanel(0);
    setEditing(false);
    rootRef.current?.focus();
  };
  const saveEdit = (boxes: Box[]) => finishEdit({ ...overrides, [index]: boxes });
  const resetEdit = () => {
    const nextOverrides = { ...overrides };
    delete nextOverrides[index];
    finishEdit(nextOverrides);
  };

  // The bars sit above and below the page, never on it. Tapping the middle
  // of the page hides them to give the comic the whole screen.
  const showBars = chrome || grid || musicOpen || motionOpen || menuOpen;
  const barClass = cn("flex shrink-0 items-center gap-2 bg-black px-3 text-zinc-100", !showBars && "hidden");
  /** Only one popover at a time. */
  const openPopover = (which: "music" | "motion" | "menu") => {
    setMusicOpen((o) => which === "music" && !o);
    setMotionOpen((o) => which === "motion" && !o);
    setMenuOpen((o) => which === "menu" && !o);
  };
  const toggleFit = () => setPrefs((p) => ({ ...p, fit: p.fit === "screen" ? "width" : "screen" }));
  const toggleRtl = () => setPrefs((p) => ({ ...p, rtl: !p.rtl }));
  // Options that live in the ⋯ menu on phones, where the bar has no room for them.
  const menuItems: MenuItem[] = [
    ...(panelMode
      ? [
          { label: "Panel transitions", icon: <Sparkles className="h-5 w-5" />, onSelect: () => openPopover("motion") },
          ...(known
            ? []
            : [
                {
                  label: "Edit this page's panels",
                  icon: <SquarePen className="h-5 w-5" />,
                  onSelect: () => setEditing(true),
                  disabled: rawPanels === undefined,
                },
              ]),
        ]
      : [
          {
            label: fit === "screen" ? "Fit to width" : "Fit to screen",
            icon: fit === "screen" ? <MoveHorizontal className="h-5 w-5" /> : <MoveVertical className="h-5 w-5" />,
            onSelect: toggleFit,
          },
        ]),
    {
      label: "Manga order (right to left)",
      icon: <span className="text-[10px] font-bold">{rtl ? "RTL" : "LTR"}</span>,
      onSelect: toggleRtl,
      pressed: rtl,
    },
    { label: "Download this page", icon: <Download className="h-5 w-5" />, onSelect: downloadPage, disabled: !pageUrl },
    { label: "All pages", icon: <LayoutGrid className="h-5 w-5" />, onSelect: () => setGrid(true) },
    ...(canFullscreen
      ? [
          {
            label: fullscreen ? "Exit full screen" : "Full screen",
            icon: fullscreen ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />,
            onSelect: toggleFullscreen,
          },
        ]
      : []),
  ];
  /** Shown in the bar from small-tablet width up; in the ⋯ menu below that. */
  const wide = "hidden sm:inline-flex";
  const pageAlt = `Page ${index + 1} of ${pages.length}`;

  return (
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Reading ${title}`}
      tabIndex={-1}
      onKeyDown={onKeyDown}
      className="fixed inset-0 z-[60] flex flex-col bg-[#0b0b0d] outline-none"
    >
      <PageLock />
      {/* Top bar */}
      <div className={cn(barClass, "min-h-14 border-b-2 border-zinc-800 pt-[env(safe-area-inset-top)]")}>
        <IconButton label="Close reader (Esc)" onClick={onClose}>
          <X className="h-5 w-5" />
        </IconButton>
        <h2 className={`${display.className} min-w-0 flex-1 truncate text-xl tracking-wide`}>{title}</h2>
        <span className="hidden text-sm font-semibold tabular-nums text-zinc-400 sm:inline">
          {index + 1} / {pages.length}
          {panelMode && steps && steps.length > 1 && ` · panel ${step + 1}/${steps.length}`}
        </span>
        <IconButton
          label={panelMode ? "Panel by panel is on (P)" : "Read panel by panel (P)"}
          aria-pressed={panelMode}
          onClick={toggleMode}
          className={cn(panelMode && "text-orange-500 opacity-100")}
        >
          <LayoutPanelLeft className="h-5 w-5" />
        </IconButton>
        {panelMode && (
          <IconButton
            label="Panel transitions"
            aria-pressed={motionOpen}
            aria-expanded={motionOpen}
            onClick={() => openPopover("motion")}
            className={wide}
          >
            <Sparkles className="h-5 w-5" />
          </IconButton>
        )}
        {panelMode ? (
          !known && (
            <IconButton
              label="Edit this page's panels"
              onClick={() => setEditing(true)}
              disabled={rawPanels === undefined}
              className={wide}
            >
              <SquarePen className="h-5 w-5" />
            </IconButton>
          )
        ) : (
          <IconButton
            label={fit === "screen" ? "Fit to width" : "Fit to screen"}
            onClick={toggleFit}
            className={wide}
          >
            {fit === "screen" ? <MoveHorizontal className="h-5 w-5" /> : <MoveVertical className="h-5 w-5" />}
          </IconButton>
        )}
        <IconButton
          label={rtl ? "Reading right to left (manga). Switch to left to right" : "Reading left to right. Switch to right to left (manga)"}
          aria-pressed={rtl}
          onClick={toggleRtl}
          className={cn("text-xs", wide)}
        >
          {rtl ? "RTL" : "LTR"}
        </IconButton>
        <IconButton label="Download this page (D)" onClick={downloadPage} disabled={!pageUrl} className={wide}>
          <Download className="h-5 w-5" />
        </IconButton>
        <IconButton
          label={music?.playing ? "Music is playing (M to pause)" : "Music"}
          aria-pressed={musicOpen}
          aria-expanded={musicOpen}
          onClick={() => openPopover("music")}
          className={cn(music?.playing && "text-orange-500 opacity-100")}
        >
          <Music className="h-5 w-5" />
        </IconButton>
        <IconButton label="All pages (G)" aria-pressed={grid} onClick={() => setGrid((g) => !g)} className={wide}>
          <LayoutGrid className="h-5 w-5" />
        </IconButton>
        {canFullscreen && (
          <IconButton
            label={fullscreen ? "Exit full screen (F)" : "Full screen (F)"}
            onClick={toggleFullscreen}
            className={wide}
          >
            {fullscreen ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}
          </IconButton>
        )}
        <IconButton
          label="More options"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          onClick={() => openPopover("menu")}
          className="sm:hidden"
        >
          <Ellipsis className="h-5 w-5" />
        </IconButton>
      </div>

      {/* Page */}
      {panelMode ? (
        <div className="min-h-0 flex-1 overflow-hidden" onClick={onPageClick} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
          {panelShown && (
            <PanelView
              src={panelShown.src}
              box={panelShown.box}
              insetY={0}
              alt={pageAlt}
              motion={prefs.motion}
              turn={turnRef.current}
              rtl={rtl}
            />
          )}
        </div>
      ) : (
        <div
          ref={scrollRef}
          className={cn("min-h-0 flex-1 overflow-auto", fit === "screen" && "overflow-hidden")}
          onClick={onPageClick}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          {pageUrl && (
            // Blob URLs from the user's own file: next/image can't optimise these.
            <img
              key={index}
              src={pageUrl}
              alt={pageAlt}
              draggable={false}
              onLoad={() => setFlip((f) => f && { ...f, ready: true })}
              className={cn(
                "mx-auto select-none",
                fit === "screen" ? "h-full w-full object-contain" : "w-full max-w-5xl"
              )}
            />
          )}
        </div>
      )}

      {flip && !panelMode && (
        <div className="pointer-events-none absolute overflow-hidden" style={flip.clip}>
          <PageFlip key={flip.id} rect={flip.page} origin={flip.origin} play={flip.ready} onDone={() => setFlip(null)}>
            <img src={flip.src} alt="" decoding="sync" className="h-full w-full" />
          </PageFlip>
        </div>
      )}

      {/* Bottom bar */}
      <div className={cn(barClass, "min-h-14 border-t-2 border-zinc-800 pb-[env(safe-area-inset-bottom)]")}>
        <IconButton label={rtl ? "Next" : "Previous"} onClick={left} disabled={rtl ? atEnd : atStart}>
          <ChevronLeft className="h-5 w-5" />
        </IconButton>
        <input
          type="range"
          min={0}
          max={last}
          value={index}
          onChange={(e) => goTo(Number(e.target.value))}
          aria-label="Page"
          aria-valuetext={pageAlt}
          dir={rtl ? "rtl" : "ltr"}
          className="min-w-0 flex-1 accent-orange-600"
        />
        <span className="w-16 text-center text-sm font-semibold tabular-nums text-zinc-400 sm:hidden">
          {index + 1}/{pages.length}
        </span>
        <IconButton label={rtl ? "Previous" : "Next"} onClick={right} disabled={rtl ? atStart : atEnd}>
          <ChevronRight className="h-5 w-5" />
        </IconButton>
      </div>

      {motionOpen && panelMode && (
        <MotionPanel motion={prefs.motion} onChange={(motion) => setPrefs((p) => ({ ...p, motion }))} />
      )}

      {menuOpen && (
        <ReaderMenu
          items={menuItems}
          onClose={() => {
            setMenuOpen(false);
            // The ⋯ button that had focus is gone; keep the reader's keys working.
            rootRef.current?.focus();
          }}
        />
      )}

      {musicOpen && (
        <MusicPanel
          state={music ?? { playing: false, mood: null, track: null, volume: prefs.volume, error: null }}
          onPlay={playMusic}
          onPause={() => player().pause()}
          onSkip={() => player().skip()}
          onVolume={(v) => {
            player().setVolume(v);
            setPrefs((p) => ({ ...p, volume: v }));
          }}
        />
      )}

      {/* All pages */}
      {grid && (
        <PageGrid
          store={store}
          count={pages.length}
          current={index}
          rtl={rtl}
          onPick={(i) => {
            goTo(i);
            setGrid(false);
          }}
        />
      )}

      {editing && pageUrl && (
        <PanelEditor
          src={pageUrl}
          page={index + 1}
          initial={rawPanels ?? []}
          rtl={rtl}
          edited={index in overrides}
          onSave={saveEdit}
          onReset={resetEdit}
          onCancel={() => {
            setEditing(false);
            rootRef.current?.focus();
          }}
        />
      )}
    </div>
  );
}
