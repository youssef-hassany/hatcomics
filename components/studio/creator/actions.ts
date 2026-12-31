"use client";

import {
  ArrowDownToLine,
  ArrowUpToLine,
  Braces,
  ClipboardPaste,
  Combine,
  Copy,
  CopyPlus,
  Download,
  FlipHorizontal2,
  Group,
  ListPlus,
  Lock,
  LockOpen,
  MoveDown,
  MoveUp,
  Pencil,
  Scissors,
  SquareSplitHorizontal,
  SquareSplitVertical,
  Trash2,
  Type,
  Ungroup,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { panelsOf } from "@/lib/studio/creator/elements";
import { download, fileName, panelBlob } from "@/lib/studio/creator/export";
import { readingOrder } from "@/lib/studio/creator/page-ops";
import {
  copySelected,
  currentPage,
  duplicateSelected,
  fitView,
  flipSelected,
  groupSelected,
  halve,
  joinSelected,
  paste,
  removeSelected,
  reorderSelected,
  selectAll,
  setSide,
  startTyping,
  ungroupSelected,
  updateSelected,
  useCreator,
} from "@/lib/studio/creator/store";
import { TOUCH } from "@/lib/studio/creator/screen";
import { isFixed } from "@/lib/studio/creator/transform";
import type { ComicElement, PanelElement, Point } from "@/lib/studio/creator/types";

export type Action = { id: string; label: string; Icon: LucideIcon; keys?: string; run: () => void };

async function savePanel(panel: PanelElement) {
  const page = currentPage();
  const { comic } = useCreator.getState();
  const n = readingOrder(panelsOf(page), comic?.direction === "rtl").findIndex((p) => p.id === panel.id) + 1;
  try {
    download(await panelBlob(page, panel), `${fileName(comic?.title ?? "")} - panel ${n}.png`);
  } catch (e) {
    toast.error((e as Error).message);
  }
}

/** Fingers have no Shift key. */
function pickMore() {
  useCreator.setState({ adding: true });
  toast("Tap other things to pick them too. Tap outside the page to stop.", { id: "stage" });
}

/** Everything the right-click menu offers here, in groups. */
export function menuFor(items: ComicElement[], at: Point): Action[][] {
  const one = items.length === 1 ? items[0] : null;
  const panels = items.filter((e): e is PanelElement => e.type === "panel");
  const loose = items.length > 0 && !panels.length && !items.every(isFixed);
  const locked = items.length > 0 && items.every((e) => e.locked);
  const yes = (on: unknown, ...list: Action[]): Action[] => (on ? list : []);
  const groups = [
    [
      ...yes(one && !locked && (one.type === "balloon" || one.type === "text"), { id: "words", label: "Change the words", Icon: Type, keys: "Enter", run: () => startTyping(one!.id) }),
      ...yes(
        one?.type === "panel" && !locked,
        { id: "across", label: "Split side by side", Icon: SquareSplitHorizontal, run: () => halve(one as PanelElement, "beside") },
        { id: "down", label: "Split, stacked", Icon: SquareSplitVertical, run: () => halve(one as PanelElement, "stacked") }
      ),
      ...yes(panels.length > 1, { id: "join", label: "Join into one panel", Icon: Combine, run: joinSelected }),
      ...yes(TOUCH && items.length, { id: "more", label: panels.length === items.length ? "Pick more panels" : "Pick more things", Icon: ListPlus, run: pickMore }),
    ],
    [
      ...yes(
        items.length,
        { id: "cut", label: "Cut", Icon: Scissors, keys: "Ctrl X", run: () => void copySelected(true) },
        { id: "copy", label: "Copy", Icon: Copy, keys: "Ctrl C", run: () => void copySelected() }
      ),
      { id: "paste", label: "Paste", Icon: ClipboardPaste, keys: "Ctrl V", run: () => void paste(at) },
      ...yes(items.length, { id: "duplicate", label: "Duplicate", Icon: CopyPlus, keys: "Ctrl D", run: duplicateSelected }),
      ...yes(!items.length, { id: "all", label: "Select everything", Icon: Group, keys: "Ctrl A", run: selectAll }),
    ],
    yes(
      loose && !locked,
      { id: "front", label: "To the front", Icon: ArrowUpToLine, keys: "Ctrl ]", run: () => reorderSelected("front") },
      { id: "forward", label: "Forward one step", Icon: MoveUp, keys: "]", run: () => reorderSelected("forward") },
      { id: "backward", label: "Back one step", Icon: MoveDown, keys: "[", run: () => reorderSelected("backward") },
      { id: "back", label: "To the back", Icon: ArrowDownToLine, keys: "Ctrl [", run: () => reorderSelected("back") }
    ),
    [
      ...yes(loose && !locked, { id: "flip", label: "Mirror", Icon: FlipHorizontal2, run: () => flipSelected(0) }),
      ...yes(loose && items.length > 1, { id: "group", label: "Group", Icon: Group, keys: "Ctrl G", run: groupSelected }),
      ...yes(
        items.some((e) => e.groupIds.length),
        { id: "ungroup", label: "Ungroup", Icon: Ungroup, keys: "Ctrl Shift G", run: ungroupSelected }
      ),
      ...yes(items.length, { id: "lock", label: locked ? "Unlock" : "Lock in place", Icon: locked ? LockOpen : Lock, run: () => updateSelected(() => ({ locked: !locked })) }),
    ],
    [
      { id: "data", label: items.length ? "See its data" : "See the page’s data", Icon: Braces, run: () => setSide("data") },
      ...yes(one?.type === "panel", { id: "picture", label: "Save this panel as a picture", Icon: Download, run: () => void savePanel(one as PanelElement) }),
      ...yes(!items.length, { id: "fit", label: "Show the whole page", Icon: Pencil, keys: "Shift 1", run: () => fitView() }),
    ],
    yes(items.length && !locked, { id: "delete", label: "Delete", Icon: Trash2, keys: "Del", run: removeSelected }),
  ];
  return groups.filter((g) => g.length);
}
