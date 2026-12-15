"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { FULL_PAGE, type Box } from "@/lib/studio/panels";
import type { Motion } from "@/lib/studio/motion";
import PageFlip from "./PageFlip";

/** Space kept around a panel, in screen pixels. */
const PAD = 16;
/** Don't blow tiny panels up past this many screen px per image px. */
const MAX_SCALE = 3;
const GLIDE = "cubic-bezier(0.45, 0, 0.2, 1)";
const SIMPLE_MS = 650;
const CINEMATIC_MS = 800;
/** Longer move when the camera pulls out to show both panels on the way. */
const PULL_OUT_MS = 1150;
/** Same panel, different framing (bars shown/hidden, window resized). */
const NUDGE_MS = 300;
const DRIFT_MS = 14000;
const DRIFT_SCALE = 1.035;
const INK_MS = 450;
const DISSOLVE_MS = 650;
/** Halftone dot radius that fully covers a 14 px cell. */
const MAX_DOT = 10.5;
const DIM = "0 0 0 100000px rgba(11, 11, 13, 0.9)";
const INK_LIGHT = "#f4f4f5";
const INK_SHADOW = "#ea580c";

/** Camera position: the page layer is translated, scaled and banked around the screen centre. */
type View = { tx: number; ty: number; s: number; r: number };
type Size = { w: number; h: number };
type Rect = { left: string; top: string; width: string; height: string };
type Ghost = {
  src: string;
  w: number;
  h: number;
  transform: string;
  spot: Rect;
  /** Turn over like paper (around this edge) instead of dissolving into dots. */
  flip: "left" | "right" | null;
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const sameBox = (a: Box, b: Box) => a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h;
const unionOf = (a: Box, b: Box): Box => {
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y };
};

/** Camera that fits `b` on screen, centred. */
function fit(b: Box, img: Size, view: Size, insetY: number): View {
  const bw = b.w * img.w;
  const bh = b.h * img.h;
  const availW = Math.max(1, view.w - PAD * 2);
  const availH = Math.max(1, view.h - PAD * 2 - insetY * 2);
  const s = Math.min(availW / bw, availH / bh, MAX_SCALE);
  return { tx: (view.w - bw * s) / 2 - b.x * img.w * s, ty: (view.h - bh * s) / 2 - b.y * img.h * s, s, r: 0 };
}

/** Every keyframe uses the same function list, so browsers interpolate it smoothly. */
const cssOf = (v: View, view: Size) => {
  const cx = view.w / 2;
  const cy = view.h / 2;
  return `translate(${cx}px, ${cy}px) rotate(${v.r}deg) translate(${-cx}px, ${-cy}px) translate(${v.tx}px, ${v.ty}px) scale(${v.s})`;
};

const rectOf = (b: Box, img: Size): Rect => ({
  left: `${b.x * img.w}px`,
  top: `${b.y * img.h}px`,
  width: `${b.w * img.w}px`,
  height: `${b.h * img.h}px`,
});

const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

type Props = {
  src: string;
  /** The panel to show, or the whole page while panels are still being found. */
  box: Box;
  /** Space taken by the reader's top and bottom bars, kept clear of the panel. */
  insetY: number;
  alt: string;
  motion: Motion;
  /** 1 when the last page change went forward, -1 when it went back. */
  turn: 1 | -1;
  rtl: boolean;
};

/**
 * One page, framed so `box` fills the screen and the rest is dimmed. Moving
 * to another box animates the camera; a new page starts whole and then dives
 * into its first panel. Animations are driven imperatively (Web Animations API)
 * so a move can have several stages and be interrupted mid-way.
 */
export default function PanelView({ src, box, insetY, alt, motion, turn, rtl }: Props) {
  const frameRef = useRef<HTMLDivElement>(null);
  const camRef = useRef<HTMLDivElement>(null);
  const driftRef = useRef<HTMLDivElement>(null);
  const spotRef = useRef<HTMLDivElement>(null);
  const inkRef = useRef<SVGSVGElement>(null);
  const inkMainRef = useRef<SVGRectElement>(null);
  const inkShadowRef = useRef<SVGRectElement>(null);
  const ghostRef = useRef<HTMLDivElement>(null);

  const [view, setView] = useState<Size>({ w: 0, h: 0 });
  const [image, setImage] = useState<(Size & { src: string }) | null>(null);
  const [entered, setEntered] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [ghost, setGhost] = useState<Ghost | null>(null);

  const placed = useRef<{ src: string; box: Box; view: View; spot: Rect } | null>(null);
  const prevSrc = useRef<string | null>(null);
  const lastImage = useRef<Size | null>(null);

  const cinematic = motion.style === "cinematic" && !reducedMotion;
  const flipOn = motion.flip && !reducedMotion;
  // Read when the page changes, without re-running that effect.
  const direction = useRef({ turn, rtl });
  direction.current = { turn, rtl };
  const ready = image?.src === src && view.w > 0;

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

  // Page changed: keep a snapshot of the old page on top, to dissolve away
  // once the new one is ready (also avoids a blank frame between pages).
  useLayoutEffect(() => {
    const old = prevSrc.current;
    prevSrc.current = src;
    if (!old || old === src) return;
    const last = placed.current;
    if (!(flipOn || (cinematic && motion.halftone)) || !last || !lastImage.current || !camRef.current) {
      setGhost(null);
      return;
    }
    // The spine is on the left when reading forward left to right.
    const { turn: t, rtl: r } = direction.current;
    const flip = flipOn ? ((t > 0) !== r ? "left" : "right") : null;
    setGhost({ src: old, ...lastImage.current, transform: getComputedStyle(camRef.current).transform, spot: last.spot, flip });
  }, [src, cinematic, flipOn, motion.halftone]);

  // New page: show it whole (after the old page dissolves), then dive in.
  useEffect(() => {
    setEntered(false);
    if (!ready) return;
    let raf = 0;
    if (ghost?.flip) return; // PageFlip clears the ghost when it has turned.
    if (ghost) {
      const t0 = performance.now();
      const step = (t: number) => {
        const k = Math.min(1, (t - t0) / DISSOLVE_MS);
        ghostRef.current?.style.setProperty("--dot", `${(MAX_DOT * (1 - easeInOut(k))).toFixed(2)}px`);
        if (k < 1) raf = requestAnimationFrame(step);
        else setGhost(null);
      };
      raf = requestAnimationFrame(step);
    } else {
      raf = requestAnimationFrame(() => {
        raf = requestAnimationFrame(() => setEntered(true));
      });
    }
    return () => cancelAnimationFrame(raf);
  }, [ready, src, ghost]);

  // Frame the target box, animating from wherever the camera is now.
  useLayoutEffect(() => {
    const cam = camRef.current;
    const spot = spotRef.current;
    const drift = driftRef.current;
    const ink = inkRef.current;
    if (!ready || !image || !cam || !spot || !drift || !ink) return;

    const target = entered ? box : FULL_PAGE;
    const next = fit(target, image, view, insetY);
    const endSpot = rectOf(target, image);
    const prev = placed.current?.src === src ? placed.current : null;

    // Start from what's on screen right now, even mid-animation.
    const moving = cam.getAnimations().length > 0;
    const startCss = moving ? getComputedStyle(cam).transform : prev ? cssOf(prev.view, view) : cssOf(next, view);
    const spotStyle = getComputedStyle(spot);
    const startSpot: Rect =
      spot.getAnimations().length > 0
        ? { left: spotStyle.left, top: spotStyle.top, width: spotStyle.width, height: spotStyle.height }
        : prev?.spot ?? endSpot;
    cam.getAnimations().forEach((a) => a.cancel());
    spot.getAnimations().forEach((a) => a.cancel());
    cam.style.transform = cssOf(next, view);
    Object.assign(spot.style, endSpot);
    placed.current = { src, box: target, view: next, spot: endSpot };

    // Leaving a panel: hide its ink and ease the drift back.
    ink.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    ink.style.opacity = "0";
    const driftAnims = drift.getAnimations();
    if (driftAnims.length) {
      const current = getComputedStyle(drift).transform;
      driftAnims.forEach((a) => a.cancel());
      if (prev && !reducedMotion) drift.animate([{ transform: current }, { transform: "none" }], { duration: 350, easing: "ease-out" });
    }

    const land = () => {
      if (!cinematic) return;
      const cx = (target.x + target.w / 2) * image.w;
      const cy = (target.y + target.h / 2) * image.h;
      if (motion.drift) {
        drift.style.transformOrigin = `${cx}px ${cy}px`;
        drift.animate([{ transform: "scale(1)" }, { transform: `scale(${DRIFT_SCALE})` }], {
          duration: DRIFT_MS,
          easing: "cubic-bezier(0.2, 0, 0.4, 1)",
          fill: "forwards",
        });
      }
      if (motion.ink && !sameBox(target, FULL_PAGE)) drawInk(target, next.s);
    };

    const drawInk = (b: Box, scale: number) => {
      const main = inkMainRef.current;
      const shadow = inkShadowRef.current;
      if (!main || !shadow) return;
      const w = b.w * image.w;
      const h = b.h * image.h;
      const stroke = 3 / scale; // 3 screen px at the landed zoom
      const offset = 4 / scale;
      Object.assign(ink.style, rectOf(b, image), { opacity: "1" });
      const perimeter = 2 * (w + h);
      for (const [rect, shift] of [
        [shadow, offset],
        [main, 0],
      ] as const) {
        rect.setAttribute("x", String(shift));
        rect.setAttribute("y", String(shift));
        rect.setAttribute("width", String(w));
        rect.setAttribute("height", String(h));
        rect.setAttribute("stroke-width", String(stroke));
        rect.setAttribute("stroke-dasharray", String(perimeter));
        rect.animate([{ strokeDashoffset: perimeter }, { strokeDashoffset: 0 }], {
          duration: INK_MS,
          delay: rect === shadow ? 120 : 0,
          easing: "cubic-bezier(0.3, 0, 0.2, 1)",
          fill: "both",
        });
      }
    };

    if (!prev || reducedMotion) return land();

    // Same panel, new framing: a short plain move.
    if (sameBox(prev.box, target)) {
      cam.animate([{ transform: startCss }, { transform: cssOf(next, view) }], { duration: NUDGE_MS, easing: GLIDE });
      spot.animate([startSpot, endSpot], { duration: NUDGE_MS, easing: GLIDE });
      return land();
    }

    let frames: Keyframe[];
    let duration = SIMPLE_MS;
    if (cinematic && motion.camera) {
      const from = prev.view;
      // Direction of travel on screen, at the zoom we're leaving.
      const dx = ((target.x + target.w / 2) - (prev.box.x + prev.box.w / 2)) * image.w * from.s;
      const dy = ((target.y + target.h / 2) - (prev.box.y + prev.box.h / 2)) * image.h * from.s;
      const dist = Math.hypot(dx, dy) || 1;
      const bank = clamp((dx / view.w) * 3, -2, 2);
      // Far apart: pull out until both panels are in view, then dive.
      const both = fit(unionOf(prev.box, target), image, view, insetY);
      const pullOut = both.s < 0.8 * Math.min(from.s, next.s);
      const mid: View = pullOut
        ? { ...both, s: both.s * 0.97, r: bank }
        : { tx: (from.tx + next.tx) / 2, ty: (from.ty + next.ty) / 2, s: (from.s + next.s) / 2, r: bank };
      // Overshoot a little past the panel in the direction of travel, then settle.
      const over = Math.min(18, dist * 0.04);
      const overshoot: View = { tx: next.tx - (dx / dist) * over, ty: next.ty - (dy / dist) * over, s: next.s * 1.004, r: -bank * 0.15 };
      duration = pullOut ? PULL_OUT_MS : CINEMATIC_MS;
      frames = [
        { transform: startCss, offset: 0, easing: "cubic-bezier(0.5, 0, 0.75, 0.6)" },
        { transform: cssOf(mid, view), offset: pullOut ? 0.45 : 0.5, easing: "cubic-bezier(0.25, 0.5, 0.35, 1)" },
        { transform: cssOf(overshoot, view), offset: 0.85, easing: "ease-in-out" },
        { transform: cssOf(next, view), offset: 1 },
      ];
    } else {
      frames = [
        { transform: startCss, easing: GLIDE },
        { transform: cssOf(next, view) },
      ];
    }

    const move = cam.animate(frames, { duration });
    spot.animate([startSpot, endSpot], { duration, easing: GLIDE });
    move.onfinish = land;
    // `motion` fields are listed individually so a new object with the same values doesn't re-run this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, image, entered, box.x, box.y, box.w, box.h, view, insetY, reducedMotion, cinematic, motion.camera, motion.drift, motion.ink]);

  const halftoneMask = "radial-gradient(circle, #000 var(--dot), transparent calc(var(--dot) + 0.5px))";

  return (
    <div ref={frameRef} className="relative h-full w-full overflow-hidden">
      <div ref={camRef} className="absolute left-0 top-0 origin-top-left will-change-transform" style={{ opacity: ready ? 1 : 0 }}>
        <div ref={driftRef}>
          {/* Blob URL from the user's own file; next/image can't optimise it. */}
          <img
            src={src}
            alt={alt}
            draggable={false}
            onLoad={(e) => {
              const size = { w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight };
              lastImage.current = size;
              setImage({ src, ...size });
            }}
            className="block max-w-none select-none"
            style={image?.src === src ? { width: image.w, height: image.h } : undefined}
          />
          {/* Dims everything outside the current panel. */}
          <div ref={spotRef} aria-hidden="true" className="pointer-events-none absolute" style={{ boxShadow: DIM }} />
          <svg ref={inkRef} aria-hidden="true" className="pointer-events-none absolute overflow-visible" style={{ opacity: 0 }}>
            <rect ref={inkShadowRef} fill="none" stroke={INK_SHADOW} />
            <rect ref={inkMainRef} fill="none" stroke={INK_LIGHT} />
          </svg>
        </div>
      </div>

      {ghost?.flip && (
        <PageFlip rect={{ left: 0, top: 0, width: view.w, height: view.h }} origin={ghost.flip} play={ready} onDone={() => setGhost(null)}>
          <div className="absolute inset-0 overflow-hidden bg-[#0b0b0d]">
            <div className="absolute left-0 top-0 origin-top-left" style={{ transform: ghost.transform }}>
              <img src={ghost.src} alt="" decoding="sync" className="block max-w-none" style={{ width: ghost.w, height: ghost.h }} />
              <div className="absolute" style={{ ...ghost.spot, boxShadow: DIM }} />
            </div>
          </div>
        </PageFlip>
      )}

      {ghost && !ghost.flip && (
        <div
          ref={ghostRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
          style={
            {
              "--dot": `${MAX_DOT}px`,
              WebkitMaskImage: halftoneMask,
              maskImage: halftoneMask,
              WebkitMaskSize: "14px 14px",
              maskSize: "14px 14px",
            } as React.CSSProperties
          }
        >
          <div className="absolute left-0 top-0 origin-top-left" style={{ transform: ghost.transform }}>
            <img src={ghost.src} alt="" decoding="sync" className="block max-w-none" style={{ width: ghost.w, height: ghost.h }} />
            <div className="absolute" style={{ ...ghost.spot, boxShadow: DIM }} />
          </div>
        </div>
      )}
    </div>
  );
}
