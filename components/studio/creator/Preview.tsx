"use client";

import { memo, useEffect, useRef, useState } from "react";
import { cn } from "@/components/ui/comic";
import { onArtLoaded } from "@/lib/studio/creator/art";
import { visualBounds } from "@/lib/studio/creator/elements";
import { needFont, onFontsLoaded } from "@/lib/studio/creator/fonts";
import type { Rect } from "@/lib/studio/creator/geometry";
import { onPictureReady } from "@/lib/studio/creator/pictures";
import { paintElement, paintPage } from "@/lib/studio/creator/render";
import type { ComicElement, Page } from "@/lib/studio/creator/types";

const listen = (fn: () => void) => {
  const off = [onArtLoaded(fn), onFontsLoaded(fn), onPictureReady(fn)];
  return () => off.forEach((o) => o());
};

/** Only draws while it's near the screen: drawers hold hundreds of these. */
function useOnScreen(ref: React.RefObject<HTMLElement | null>) {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const watch = new IntersectionObserver(([entry]) => setSeen(entry.isIntersecting), { rootMargin: "160px" });
    watch.observe(el);
    return () => watch.disconnect();
  }, [ref]);
  return seen;
}

type DrawFn = (ctx: CanvasRenderingContext2D, width: number, height: number, scale: number) => boolean | void;

/** A small canvas that repaints when the art or fonts it needs arrive. */
export function Sketch({ draw, className, label }: { draw: DrawFn; className?: string; label?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const seen = useOnScreen(ref);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !seen) return;
    let frame = 0;
    const paint = () => {
      frame = 0;
      const { width, height } = canvas.getBoundingClientRect();
      if (!width || !height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      const ctx = canvas.getContext("2d")!;
      ctx.scale(dpr, dpr);
      draw(ctx, width, height, dpr);
    };
    const later = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };
    paint();
    const off = listen(later);
    return () => {
      off();
      cancelAnimationFrame(frame);
    };
  }, [draw, seen]);
  return <canvas ref={ref} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} className={cn("block h-full w-full", className)} />;
}

type ElementSketchProps = {
  make: () => ComicElement | null;
  /** Says when to draw something else in the same tile. */
  id: string;
  className?: string;
  pad?: number;
  /** Fill the tile with this part of it. */
  focus?: (el: ComicElement) => Rect | null;
};

/** One element, as big as fits. */
export const ElementSketch = memo(function ElementSketch({ make, id, className, pad = 5, focus }: ElementSketchProps) {
  const maker = useRef(make);
  maker.current = make;
  const [draw] = useState<DrawFn>(() => (ctx: CanvasRenderingContext2D, width: number, height: number, dpr: number) => {
    const el = maker.current();
    if (!el) return;
    if (el.type === "text" || el.type === "balloon") void needFont(el.fontFamily, el.text);
    const b = focus?.(el) ?? visualBounds(el);
    const tail = el.type === "balloon" && el.tail ? Math.max(0, el.tail.tip[1] - el.height) : 0;
    const w = b.width + (el.type === "drawing" ? el.strokeWidth * 2 : 0);
    const h = b.height + tail + (el.type === "drawing" ? el.strokeWidth * 2 : 0);
    const k = Math.min((width - pad * 2) / w, (height - pad * 2) / h);
    ctx.translate(width / 2, height / 2);
    ctx.scale(k, k);
    ctx.translate(-b.x - b.width / 2, -b.y - (b.height + tail) / 2);
    paintElement(ctx, el, { scale: k * dpr, guides: true, cache: false });
  });
  return <Sketch key={id} draw={draw} className={className} />;
});

/** A page, small. */
export function PageSketch({ page, className, crop }: { page: Page; className?: string; crop?: { width: number; height: number } }) {
  const [draw, setDraw] = useState<DrawFn>(() => () => {});
  useEffect(() => {
    setDraw(() => (ctx: CanvasRenderingContext2D, width: number, height: number, dpr: number) => {
      const k = Math.min(width / (crop?.width ?? page.width), height / (crop?.height ?? page.height));
      ctx.scale(k, k);
      paintPage(ctx, page, { scale: k * dpr, guides: false, cache: false });
    });
  }, [page, crop]);
  return <Sketch draw={draw} className={className} />;
}
