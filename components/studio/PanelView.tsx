"use client";

import { useEffect, useRef, useState } from "react";
import { FULL_PAGE, type Box } from "@/lib/studio/panels";

/** Space kept around a panel, in screen pixels. */
const PAD = 16;
/** Don't blow tiny panels up past this many screen px per image px. */
const MAX_SCALE = 3;
const EASE = "650ms cubic-bezier(0.45, 0, 0.2, 1)";

type Props = {
  src: string;
  /** The panel to show, or the whole page while panels are still being found. */
  box: Box;
  /** Space taken by the reader's top and bottom bars, kept clear of the panel. */
  insetY: number;
  alt: string;
};

/**
 * One page, zoomed and panned so `box` fills the screen, with the rest of the
 * page dimmed. Changing `box` glides to the next panel; a new page starts on
 * the whole page and then zooms into its first panel.
 */
export default function PanelView({ src, box, insetY, alt }: Props) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ w: 0, h: 0 });
  const [image, setImage] = useState<{ src: string; w: number; h: number } | null>(null);
  const [entered, setEntered] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setView({ w: width, h: height });
    });
    ro.observe(el);
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener("change", onChange);
    return () => {
      ro.disconnect();
      mq.removeEventListener("change", onChange);
    };
  }, []);

  const ready = image?.src === src && view.w > 0;

  // New page: show it whole for a beat (no animation), then zoom in.
  useEffect(() => {
    setEntered(false);
    if (!ready) return;
    let inner = 0;
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => setEntered(true));
    });
    return () => {
      cancelAnimationFrame(outer);
      cancelAnimationFrame(inner);
    };
  }, [ready, src]);

  const target = entered ? box : FULL_PAGE;
  let transform = "none";
  let spot = { left: 0, top: 0, width: 0, height: 0 };
  if (ready && image) {
    const bw = target.w * image.w;
    const bh = target.h * image.h;
    const availW = Math.max(1, view.w - PAD * 2);
    const availH = Math.max(1, view.h - PAD * 2 - insetY * 2);
    const scale = Math.min(availW / bw, availH / bh, MAX_SCALE);
    const tx = (view.w - bw * scale) / 2 - target.x * image.w * scale;
    const ty = (view.h - bh * scale) / 2 - target.y * image.h * scale;
    transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
    spot = { left: target.x * image.w, top: target.y * image.h, width: bw, height: bh };
  }

  const animate = entered && !reducedMotion;
  const transition = animate
    ? `transform ${EASE}, left ${EASE}, top ${EASE}, width ${EASE}, height ${EASE}`
    : "none";

  return (
    <div ref={frameRef} className="relative h-full w-full overflow-hidden">
      <div
        className="absolute left-0 top-0 origin-top-left will-change-transform"
        style={{ transform, transition, opacity: ready ? 1 : 0 }}
      >
        {/* Blob URL from the user's own file; next/image can't optimise it. */}
        <img
          src={src}
          alt={alt}
          draggable={false}
          onLoad={(e) =>
            setImage({ src, w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })
          }
          className="block max-w-none select-none"
          style={image?.src === src ? { width: image.w, height: image.h } : undefined}
        />
        {/* Dims everything outside the current panel. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute"
          style={{ ...spot, transition, boxShadow: "0 0 0 100000px rgba(11, 11, 13, 0.9)" }}
        />
      </div>
    </div>
  );
}
