"use client";

import { Fragment, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { cn } from "@/components/ui/comic";
import { keyNames } from "@/lib/studio/creator/screen";
import { currentPage, selectedOf, useCreator } from "@/lib/studio/creator/store";
import type { Point } from "@/lib/studio/creator/types";
import { menuFor } from "./actions";
import { useDismiss } from "./controls";

/** Right click, or a long press. `at` is in pixels from the corner of the drawing area. */
export default function ContextMenu({ at, onClose }: { at: Point; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [groups] = useState(() => {
    const { selection, view } = useCreator.getState();
    return menuFor(selectedOf(currentPage(), selection), [view.x + at[0] / view.zoom, view.y + at[1] / view.zoom]);
  });
  const [spot, setSpot] = useState<Point>(at);
  useDismiss(true, onClose, ref);

  // Keep it on screen, and let the arrow keys work straight away.
  useLayoutEffect(() => {
    const box = ref.current!;
    const area = box.offsetParent as HTMLElement;
    setSpot([Math.max(6, Math.min(at[0], area.clientWidth - box.offsetWidth - 10)), Math.max(6, Math.min(at[1], area.clientHeight - box.offsetHeight - 10))]);
    box.querySelector("button")?.focus({ preventScroll: true });
  }, [at]);

  const onKeyDown = (e: KeyboardEvent) => {
    e.stopPropagation();
    const step = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if (e.key === "Tab") onClose();
    if (!step) return;
    e.preventDefault();
    const list = [...ref.current!.querySelectorAll("button")];
    const i = list.indexOf(document.activeElement as HTMLButtonElement);
    list[(i + step + list.length) % list.length]?.focus();
  };

  return (
    <div
      ref={ref}
      data-stage-ui
      role="menu"
      aria-label="What to do with it"
      onKeyDown={onKeyDown}
      onContextMenu={(e) => e.preventDefault()}
      className="absolute z-20 max-h-[calc(100%-12px)] w-60 overflow-y-auto border-2 border-zinc-700 bg-black py-1 text-zinc-100 shadow-[4px_4px_0_0_#ea580c]"
      style={{ left: spot[0], top: spot[1] }}
    >
      {groups.map((g, i) => (
        <Fragment key={g[0].id}>
          {i > 0 && <div className="my-1 border-t-2 border-zinc-800" role="separator" />}
          {g.map(({ id, label, Icon, keys, run }) => (
            <button
              key={id}
              type="button"
              role="menuitem"
              onClick={() => {
                onClose();
                run();
              }}
              className={cn(
                "flex min-h-8 w-full cursor-pointer items-center gap-2.5 px-3 text-left text-sm font-semibold hover:bg-zinc-800 focus:bg-zinc-800 focus:outline-none [@media(pointer:coarse)]:min-h-11",
                id === "delete" && "text-red-400"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="flex-1">{label}</span>
              {keys && <kbd className="font-sans text-xs text-zinc-500 [@media(pointer:coarse)]:hidden">{keyNames(keys)}</kbd>}
            </button>
          ))}
        </Fragment>
      ))}
    </div>
  );
}
