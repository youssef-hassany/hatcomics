"use client";

import { useLayoutEffect, useRef, type CSSProperties, type KeyboardEvent } from "react";
import { testCtx } from "@/lib/studio/creator/art";
import { balloonText, byIndex, childrenOf, panelsOf } from "@/lib/studio/creator/elements";
import { cssFamily, cssFont, fontOf, isRtl } from "@/lib/studio/creator/fonts";
import { readingOrder } from "@/lib/studio/creator/page-ops";
import { TOUCH } from "@/lib/studio/creator/screen";
import { currentPage, pageOf, setDrawer, setSide, startTyping, stopTyping, typeText, useCreator, type View } from "@/lib/studio/creator/store";
import { baselineShift, textBlockOf } from "@/lib/studio/creator/text";
import type { BalloonElement, TextElement } from "@/lib/studio/creator/types";
import { usePhone } from "./useLayout";

/** iPhones zoom the whole page into text boxes with letters smaller than this. */
const SMALLEST = 16;

/** Bubbles in reading order: Tab goes to the next one while lettering. */
function nextBubble(id: string): string | null {
  const page = currentPage();
  const rtl = useCreator.getState().comic?.direction === "rtl";
  const words = (list: ReturnType<typeof childrenOf>) => list.filter((e) => e.type === "balloon" && !e.locked);
  const order = [...readingOrder(panelsOf(page), rtl).flatMap((p) => readingOrder(words(childrenOf(page, p.id)), rtl)), ...words(page.elements.filter((e) => !e.frameId).sort(byIndex))];
  const at = order.findIndex((e) => e.id === id);
  return order.length > 1 ? order[(at + 1) % order.length].id : null;
}

/** Brings the words close on touch screens, above the keyboard, and goes back afterwards. */
function useCloseUp(el: BalloonElement | TextElement) {
  const phone = usePhone();
  useLayoutEffect(() => {
    if (phone) {
      // The keyboard needs that room.
      setDrawer(null);
      setSide(null);
    }
    if (!phone && !TOUCH) return;
    const { view, viewport } = useCreator.getState();
    const zoom = Math.max(view.zoom, Math.min(21 / el.fontSize, (viewport.width - 40) / el.width));
    const close: View = { zoom, x: el.x + el.width / 2 - viewport.width / 2 / zoom, y: el.y + el.height / 2 - (viewport.height * 0.27) / zoom };
    useCreator.setState({ view: close });
    return () => {
      if (useCreator.getState().view === close) useCreator.setState({ view });
    };
    // Only when typing starts: the words change while typing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phone, el.id]);
}

function Field({ el, view }: { el: BalloonElement | TextElement; view: View }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useCloseUp(el);

  useLayoutEffect(() => {
    const box = ref.current!;
    box.focus({ preventScroll: true });
    // Typing replaces the words, a click puts the cursor between them.
    box.select();
  }, []);

  // As tall as its words.
  useLayoutEffect(() => {
    const box = ref.current!;
    box.style.height = "0";
    box.style.height = `${box.scrollHeight}px`;
  });

  const onKeyDown = (e: KeyboardEvent) => {
    e.stopPropagation();
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Escape" || (e.key === "Enter" && (e.ctrlKey || e.metaKey || (effect && !e.shiftKey)))) {
      e.preventDefault();
      stopTyping();
    } else if (e.key === "Tab") {
      const next = nextBubble(el.id);
      if (!next) return;
      e.preventDefault();
      stopTyping();
      startTyping(next);
    }
  };

  const effect = el.type === "text" && el.effect;
  const cx = (el.x + el.width / 2 - view.x) * view.zoom;
  const shared = {
    ref,
    value: el.text,
    maxLength: 2000,
    dir: "auto" as const,
    spellCheck: false,
    onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => typeText(el.id, e.target.value),
    onBlur: stopTyping,
    onKeyDown,
  };

  // Bent, outlined letters can't be typed in place: a small box above them instead.
  if (effect)
    return (
      <textarea
        data-stage-ui
        aria-label="Words"
        rows={1}
        {...shared}
        className="absolute z-10 w-64 max-w-[90%] resize-none overflow-hidden border-4 border-black bg-white px-3 py-1.5 text-center text-xl font-bold text-black shadow-[4px_4px_0_0_#ea580c] outline-none"
        style={{ left: cx, top: Math.max(8, (el.y - view.y) * view.zoom - 66), transform: "translateX(-50%)" }}
      />
    );

  const block = el.type === "balloon" ? balloonText(el, true) : textBlockOf({ ...el, raw: true });
  const px = el.fontSize * view.zoom;
  const size = Math.max(SMALLEST, px);
  const per = size / el.fontSize;
  const ctx = testCtx();
  ctx.font = cssFont(el.fontFamily, size);
  const m = ctx.measureText("x");
  const down = baselineShift(el, isRtl(el.text)) * size - (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2;
  const style: CSSProperties = {
    left: cx,
    top: (el.y + el.height / 2 - view.y) * view.zoom,
    // The same width as the words on the page, so lines break in the same places.
    width: el.text ? Math.max(block.width * per + 2, size * 0.8) : size * 6,
    fontFamily: cssFamily(el.fontFamily),
    fontSize: size,
    fontWeight: fontOf(el.fontFamily).weight[0],
    // Letters as wide as on the canvas, not rounded to whole pixels.
    textRendering: "geometricPrecision",
    lineHeight: `${size * el.lineHeight}px`,
    textAlign: el.text ? el.textAlign : "center",
    textTransform: el.caps ? "uppercase" : "none",
    whiteSpace: el.type === "text" && el.autoResize ? "pre" : "pre-wrap",
    color: el.type === "balloon" ? el.textColor : el.strokeColor,
    transform: `translate(-50%, -50%) rotate(${el.angle}rad) scale(${px / size}) translateY(${down}px)`,
  };
  return (
    <textarea
      data-stage-ui
      aria-label="Words"
      placeholder="Type here"
      rows={1}
      {...shared}
      className="absolute z-10 resize-none overflow-hidden border-0 bg-transparent p-0 caret-orange-600 outline-none placeholder:text-current placeholder:opacity-40"
      style={style}
    />
  );
}

/** Typing straight into a bubble. */
export default function TypingBox() {
  const typing = useCreator((s) => s.typing);
  const el = useCreator((s) => (s.typing ? pageOf(s).elements.find((e) => e.id === s.typing) : undefined));
  const view = useCreator((s) => s.view);
  if (!typing || !el || (el.type !== "balloon" && el.type !== "text")) return null;
  return <Field key={el.id} el={el} view={view} />;
}
