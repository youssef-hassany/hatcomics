"use client";

import { useEffect, type RefObject } from "react";
import { flushSync } from "react-dom";
import { toast } from "sonner";
import { isTyping, type Stage } from "@/lib/studio/creator/stage";
import {
  addPhotos,
  copySelected,
  currentPage,
  duplicateSelected,
  fitView,
  goToPage,
  groupSelected,
  keptCopy,
  moveSelected,
  pasteText,
  redo,
  removeSelected,
  reorderSelected,
  select,
  selectAll,
  selected,
  setDrawer,
  setTool,
  startTyping,
  undo,
  ungroupSelected,
  useCreator,
  viewCenter,
  zoomTo,
  type ToolId,
} from "@/lib/studio/creator/store";
import { boundsOfAll } from "@/lib/studio/creator/elements";

const TOOLS: Record<string, ToolId> = { v: "select", h: "hand", d: "draw", p: "draw", e: "erase", b: "fill", g: "fill", t: "text", c: "cut", n: "panel", r: "rectangle", o: "ellipse", l: "line", a: "arrow" };

/** For the shortcuts window. */
export const SHORTCUTS: [title: string, keys: [string, string][]][] = [
  [
    "Tools",
    [
      ["V", "Select"],
      ["D", "Draw"],
      ["E", "Eraser"],
      ["B", "Paint bucket"],
      ["T", "Text"],
      ["R / O", "Rectangle / circle"],
      ["L / A", "Line / arrow"],
      ["N", "New panel"],
      ["C", "Cut a panel"],
      ["Space + drag", "Move around"],
    ],
  ],
  [
    "Changing things",
    [
      ["Enter", "Change the words in a bubble. Or just start typing"],
      ["Tab", "While typing: on to the next bubble"],
      ["Arrows", "Nudge. With Shift, further"],
      ["[  ]", "Back or forward one step. With Ctrl, all the way"],
      ["Ctrl D", "Duplicate. Or hold Alt and drag"],
      ["Ctrl G", "Group. With Shift, ungroup"],
      ["Shift", "While dragging: straight lines, squares, whole angles"],
      ["Del", "Delete"],
      ["Ctrl Z", "Undo. With Shift, redo"],
    ],
  ],
  [
    "The page",
    [
      ["Ctrl + wheel", "Zoom"],
      ["Shift 1", "Show the whole page"],
      ["Shift 2", "Zoom to what's selected"],
      ["Page Up / Down", "Previous / next page"],
      ["Ctrl C / V", "Copy and paste, between pages and comics too"],
    ],
  ],
];

/** The letter on the key. On Arabic keyboards that's the Latin letter printed next to it. */
const letterOf = (e: KeyboardEvent) => (/^[a-z]$/i.test(e.key) ? e.key.toLowerCase() : e.code.startsWith("Key") ? e.code[3].toLowerCase() : e.key.toLowerCase());

/**
 * Keys that write something. "Dead" is an accent waiting for its letter. The لا key
 * of Arabic keyboards writes two letters, which browsers report in different ways.
 */
const writes = ({ key, code }: KeyboardEvent) => key.length === 1 || key === "Dead" || /^[^\u0000-\u007f]+$/.test(key) || ((!key || key === "Unidentified") && code.startsWith("Key"));

const zoomBy = (k: number) => zoomTo(useCreator.getState().view.zoom * k);

/** With Ctrl or Cmd. */
const COMMANDS: Record<string, (shift: boolean) => void> = {
  z: (shift) => (shift ? redo() : undo()),
  y: redo,
  a: selectAll,
  d: duplicateSelected,
  g: (shift) => (shift ? ungroupSelected() : groupSelected()),
  c: () => void copySelected(),
  x: () => void copySelected(true),
  s: () => void toast("Changes save by themselves on this device. To keep a file, use Export."),
  "=": () => zoomBy(1.25),
  "+": () => zoomBy(1.25),
  "-": () => zoomBy(1 / 1.25),
  "0": () => fitView(),
  "[": () => reorderSelected("back"),
  "]": () => reorderSelected("front"),
};

function turnPage(by: number) {
  const { comic, pageId } = useCreator.getState();
  const pages = comic?.pages ?? [];
  const next = pages[pages.findIndex((p) => p.id === pageId) + by];
  if (next) goToPage(next.id);
}

function escape() {
  const { selection, tool } = useCreator.getState();
  if (selection.length) select([]);
  else if (tool !== "select") setTool("select");
  else setDrawer(null);
}

/** On their own. `step` is how far arrows nudge, in page units. */
const KEYS: Record<string, (step: number) => void> = {
  Escape: escape,
  Delete: removeSelected,
  Backspace: removeSelected,
  ArrowLeft: (step) => moveSelected(-step, 0),
  ArrowRight: (step) => moveSelected(step, 0),
  ArrowUp: (step) => moveSelected(0, -step),
  ArrowDown: (step) => moveSelected(0, step),
  PageUp: () => turnPage(-1),
  PageDown: () => turnPage(1),
};

/** Keyboard and clipboard for the whole editor. `on` is false while a window or the reader is open. */
export function useShortcuts(on: boolean, stage: RefObject<Stage | null>, showKeys: () => void) {
  useEffect(() => {
    if (!on) return;

    /** Returns true when the key did something, so the browser leaves it alone. */
    const command = (e: KeyboardEvent, letter: string): boolean => {
      const run = COMMANDS[letter];
      // Text picked in a panel, such as the data, copies as usual.
      if (!run || ((letter === "c" || letter === "x") && window.getSelection()?.toString())) return false;
      run(e.shiftKey);
      return true;
    };

    const plain = (e: KeyboardEvent, letter: string): boolean => {
      const s = useCreator.getState();
      const page = currentPage();
      if (KEYS[e.key]) {
        KEYS[e.key]((e.shiftKey ? 24 : 3) * (Math.min(page.width, page.height) / 1200));
        return true;
      }
      if (e.shiftKey && (e.code === "Digit1" || e.code === "Digit2")) {
        const items = e.code === "Digit2" ? selected() : [];
        fitView(items.length ? boundsOfAll(items) : undefined, items.length ? 60 : undefined);
        return true;
      }
      // A bubble is selected: letters go into it, as on a slide.
      const words = s.tool === "select" ? selected() : [];
      if (words.length === 1 && (words[0].type === "balloon" || words[0].type === "text") && !words[0].locked && (writes(e) || e.key === "Enter")) {
        flushSync(() => startTyping(words[0].id));
        // The key itself is typed by the browser, into the box that just opened.
        return e.key === "Enter";
      }
      if (e.key === "?") {
        showKeys();
        return true;
      }
      if (e.key === "[" || e.key === "]") {
        reorderSelected(e.key === "]" ? "forward" : "backward");
        return true;
      }
      const tool = e.shiftKey ? undefined : TOOLS[letter];
      if (tool) setTool(tool);
      return !!tool;
    };

    const down = (e: KeyboardEvent) => {
      if (e.defaultPrevented || isTyping(e.target) || e.isComposing) return;
      // Half-way through a drag only Escape makes sense.
      if (useCreator.getState().gesture || e.key === "Escape") {
        if (e.key === "Escape" && stage.current?.escape()) return e.preventDefault();
        if (useCreator.getState().gesture) return;
      }
      const letter = letterOf(e);
      const onButton = (e.target as HTMLElement).closest?.("button, a, [role=button]");
      if (onButton && (e.key === "Enter" || e.key === " ")) return;
      if (e.altKey) return;
      if (e.ctrlKey || e.metaKey ? command(e, letter) : plain(e, letter)) e.preventDefault();
    };

    const paste = (e: ClipboardEvent) => {
      if (isTyping(e.target) || !e.clipboardData) return;
      const kept = keptCopy();
      const files = kept ? [] : [...e.clipboardData.files].filter((f) => f.type.startsWith("image/"));
      const text = kept ?? e.clipboardData.getData("text/plain");
      if (!files.length && !text) return;
      e.preventDefault();
      if (files.length) void addPhotos(files, viewCenter());
      else pasteText(text);
      if (useCreator.getState().tool !== "select") setTool("select");
    };

    window.addEventListener("keydown", down);
    document.addEventListener("paste", paste);
    return () => {
      window.removeEventListener("keydown", down);
      document.removeEventListener("paste", paste);
    };
  }, [on, stage, showKeys]);
}
