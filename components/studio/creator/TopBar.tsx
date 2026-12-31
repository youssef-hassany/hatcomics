"use client";

import { useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  Braces,
  ChevronLeft,
  ChevronRight,
  Download,
  Ellipsis,
  Keyboard,
  Maximize,
  Minus,
  Plus,
  Redo2,
  SlidersHorizontal,
  Undo2,
  type LucideIcon,
} from "lucide-react";
import { cn, display } from "@/components/ui/comic";
import { fitView, goToPage, redo, setDrawer, setSide, setTitle, undo, useCreator, zoomTo } from "@/lib/studio/creator/store";
import { BarButton, useDismiss } from "./controls";
import type { SaveState } from "./useAutosave";
import { usePhone } from "./useLayout";

const SAVED: Record<SaveState, { text: string; hint: string }> = {
  saved: { text: "Saved on this device", hint: "Kept in this browser. Use Export to save a file as well" },
  saving: { text: "Saving…", hint: "" },
  full: { text: "Not saved: no room left", hint: "This browser has no room left for the site. Save the comic as a file from Export, then delete an old one" },
  failed: { text: "Not saved", hint: "This browser didn't let the site save. Save the comic as a file from Export" },
};

function PageNav({ className }: { className?: string }) {
  const pages = useCreator((s) => s.comic?.pages);
  const pageId = useCreator((s) => s.pageId);
  if (!pages) return null;
  const at = pages.findIndex((p) => p.id === pageId);
  return (
    <div className={cn("flex items-center", className)}>
      <BarButton label="Previous page (Page Up)" disabled={at <= 0} onClick={() => goToPage(pages[at - 1].id)} className="min-w-7 px-0.5">
        <ChevronLeft className="h-5 w-5" />
      </BarButton>
      <BarButton label="All pages" onClick={() => setDrawer(useCreator.getState().drawer === "pages" ? null : "pages")} className="tabular-nums">
        Page {at + 1} of {pages.length}
      </BarButton>
      <BarButton label="Next page (Page Down)" disabled={at >= pages.length - 1} onClick={() => goToPage(pages[at + 1].id)} className="min-w-7 px-0.5">
        <ChevronRight className="h-5 w-5" />
      </BarButton>
    </div>
  );
}

function Zoom() {
  const zoom = useCreator((s) => s.view.zoom);
  return (
    <div className="flex items-center">
      <BarButton label="Zoom out (Ctrl −)" onClick={() => zoomTo(zoom / 1.25)} className="max-lg:hidden">
        <Minus className="h-4 w-4" />
      </BarButton>
      <BarButton label="Show the whole page (Shift 1)" onClick={() => fitView()} className="w-12 px-0 tabular-nums">
        {Math.round(zoom * 100)}%
      </BarButton>
      <BarButton label="Zoom in (Ctrl +)" onClick={() => zoomTo(zoom * 1.25)} className="max-lg:hidden">
        <Plus className="h-4 w-4" />
      </BarButton>
    </div>
  );
}

/** Small sticker-like button for the two things people come here to do. */
function Main({ yellow, className, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { yellow?: boolean }) {
  return (
    <button
      type="button"
      className={cn(
        display.className,
        "inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 border-2 border-black px-3 text-lg leading-none tracking-wide transition-colors motion-reduce:transition-none",
        yellow ? "bg-yellow-300 text-black hover:bg-yellow-200" : "bg-orange-600 text-white hover:bg-orange-500",
        "focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-yellow-300",
        className
      )}
      {...rest}
    />
  );
}

function PhoneMenu({ items, onClose }: { items: { label: string; Icon: LucideIcon; run: () => void }[]; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useDismiss(true, onClose, ref);
  return (
    <div ref={ref} role="menu" aria-label="More" className="absolute right-2 top-full z-40 mt-1 w-60 border-2 border-zinc-700 bg-black p-1 text-zinc-100 shadow-[4px_4px_0_0_#ea580c]">
      {items.map(({ label, Icon, run }) => (
        <button
          key={label}
          type="button"
          role="menuitem"
          onClick={() => {
            onClose();
            run();
          }}
          className="flex min-h-11 w-full cursor-pointer items-center gap-3 px-3 text-left font-semibold hover:bg-zinc-800"
        >
          <Icon className="h-5 w-5" aria-hidden="true" /> {label}
        </button>
      ))}
    </div>
  );
}

type Props = { saving: SaveState; onRead: () => void; onExport: () => void; onKeys: () => void };

export default function TopBar({ saving, onRead, onExport, onKeys }: Props) {
  const title = useCreator((s) => s.comic?.title ?? "");
  const side = useCreator((s) => s.side);
  const picked = useCreator((s) => s.selection.length > 0);
  const canUndo = useCreator((s) => s.past.length > 0 && !s.gesture);
  const canRedo = useCreator((s) => s.future.length > 0 && !s.gesture);
  const phone = usePhone();
  const [menu, setMenu] = useState(false);
  const state = SAVED[saving];
  const bad = saving === "full" || saving === "failed";

  const history: ReactNode = (
    <div className="flex items-center">
      <BarButton label="Undo (Ctrl Z)" disabled={!canUndo} onClick={undo}>
        <Undo2 className="h-5 w-5" />
      </BarButton>
      <BarButton label="Redo (Ctrl Shift Z)" disabled={!canRedo} onClick={redo}>
        <Redo2 className="h-5 w-5" />
      </BarButton>
    </div>
  );

  return (
    <header className="relative z-40 flex min-h-13 shrink-0 items-center gap-1 border-b-2 border-zinc-800 bg-black px-1.5 pt-[env(safe-area-inset-top)] sm:gap-2 sm:px-2.5">
      <Link
        href="/studio/creator"
        aria-label="Back to your comics"
        title="Back to your comics"
        className="inline-flex h-9 w-9 shrink-0 items-center justify-center text-zinc-300 hover:bg-zinc-800 hover:text-white focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-yellow-300"
      >
        <ArrowLeft className="h-5 w-5" />
      </Link>
      <div className="min-w-0 flex-1">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
          onBlur={() => !title.trim() && setTitle("Untitled comic")}
          aria-label="Comic title"
          dir="auto"
          className={cn(display.className, "block w-full max-w-sm truncate border-b-2 border-transparent bg-transparent px-1 text-left text-xl leading-tight tracking-wide text-white outline-none hover:border-zinc-700 focus:border-orange-500")}
        />
        <p title={state.hint} aria-live="polite" className={cn("truncate px-1 text-xs font-semibold", bad ? "text-red-400" : "text-zinc-500")}>
          {state.text}
        </p>
      </div>
      {history}
      {phone ? (
        <>
          <BarButton label="More" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
            <Ellipsis className="h-5 w-5" />
          </BarButton>
          {menu && (
            <PhoneMenu
              onClose={() => setMenu(false)}
              items={[
                { label: "Read it", Icon: BookOpen, run: onRead },
                { label: "Export", Icon: Download, run: onExport },
                { label: picked ? "Change what’s selected" : "Page settings", Icon: SlidersHorizontal, run: () => setSide("edit") },
                { label: "See it as data", Icon: Braces, run: () => setSide("data") },
                { label: "Show the whole page", Icon: Maximize, run: () => fitView() },
              ]}
            />
          )}
        </>
      ) : (
        <>
          <PageNav />
          <Zoom />
          <BarButton label="Edit what’s selected" active={side === "edit"} onClick={() => setSide(side === "edit" ? null : "edit")}>
            <SlidersHorizontal className="h-5 w-5" />
          </BarButton>
          <BarButton label="See it as data" active={side === "data"} onClick={() => setSide(side === "data" ? null : "data")}>
            <Braces className="h-5 w-5" />
          </BarButton>
          <BarButton label="Keyboard shortcuts (?)" onClick={onKeys} className="max-lg:hidden">
            <Keyboard className="h-5 w-5" />
          </BarButton>
          <Main yellow onClick={onRead}>
            <BookOpen className="h-4 w-4" aria-hidden="true" /> Read it
          </Main>
          <Main onClick={onExport}>
            <Download className="h-4 w-4" aria-hidden="true" /> Export
          </Main>
        </>
      )}
    </header>
  );
}

export { PageNav };
