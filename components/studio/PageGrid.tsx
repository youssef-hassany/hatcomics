"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/components/ui/comic";
import type { PageStore } from "@/lib/studio/pageStore";

type Props = {
  store: PageStore;
  count: number;
  current: number;
  rtl: boolean;
  onPick: (index: number) => void;
};

/** Every page as a small thumbnail. Thumbnails are made only as they scroll near. */
export default function PageGrid({ store, count, current, rtl, onPick }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);

  // Open with the current page in view.
  useEffect(() => {
    scrollRef.current
      ?.querySelector<HTMLElement>('[aria-current="page"]')
      ?.scrollIntoView({ block: "center" });
  }, []);

  return (
    <div ref={scrollRef} className="absolute inset-0 z-[5] overflow-auto bg-[#0b0b0d]/95 px-4 pb-20 pt-20">
      <div dir={rtl ? "rtl" : "ltr"} className="mx-auto grid max-w-6xl grid-cols-3 gap-4 sm:grid-cols-4 md:grid-cols-6">
        {Array.from({ length: count }, (_, i) => (
          <Thumb key={i} store={store} index={i} current={i === current} root={scrollRef} onPick={onPick} />
        ))}
      </div>
    </div>
  );
}

function Thumb({
  store,
  index,
  current,
  root,
  onPick,
}: {
  store: PageStore;
  index: number;
  current: boolean;
  root: React.RefObject<HTMLDivElement | null>;
  onPick: (index: number) => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let live = true;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) {
          // Scrolled away before it was made: let the ones in view go first.
          store.cancelThumb(index);
          return;
        }
        store.thumb(index).then((url) => {
          if (!live || !url) return;
          setSrc(url);
          io.disconnect();
        });
      },
      // Start a little before the thumbnail scrolls into view.
      { root: root.current, rootMargin: "400px 0px" }
    );
    io.observe(el);
    return () => {
      live = false;
      io.disconnect();
      store.cancelThumb(index);
    };
  }, [store, index, root]);

  return (
    <button
      ref={ref}
      type="button"
      onClick={() => onPick(index)}
      aria-label={`Go to page ${index + 1}`}
      aria-current={current ? "page" : undefined}
      className={cn(
        "group flex flex-col items-center gap-1 text-sm font-semibold text-zinc-400",
        "focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-yellow-300"
      )}
    >
      <span
        className={cn(
          "block aspect-[2/3] w-full overflow-hidden border-2 bg-zinc-900 transition-colors",
          current ? "border-orange-600" : "border-zinc-800 group-hover:border-zinc-400"
        )}
      >
        {src && (
          // Small JPEG made from the user's own file; next/image can't optimise it.
          <img src={src} alt="" className="h-full w-full object-cover" />
        )}
      </span>
      <span className={cn("tabular-nums", current && "text-orange-500")}>{index + 1}</span>
    </button>
  );
}
