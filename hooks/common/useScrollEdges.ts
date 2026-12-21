import { useCallback, useEffect, useRef, useState } from "react";

/**
 * For a horizontally scrolling row: whether there is more to see on the left
 * and on the right. `fadeStyle` fades out those edges so the row reads as
 * scrollable (phones hide the scrollbar).
 */
export const useScrollEdges = <T extends HTMLElement>() => {
  const ref = useRef<T>(null);
  const [edges, setEdges] = useState({ start: false, end: false });

  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const start = el.scrollLeft > 2;
    const end = el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
    setEdges((prev) => (prev.start === start && prev.end === end ? prev : { start, end }));
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    measure();
    el.addEventListener("scroll", measure, { passive: true });
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => {
      el.removeEventListener("scroll", measure);
      observer.disconnect();
    };
  }, [measure]);

  const fade = "3rem";
  const mask = `linear-gradient(to right, ${edges.start ? "transparent" : "#000"}, #000 ${
    edges.start ? fade : "0"
  }, #000 calc(100% - ${edges.end ? fade : "0px"}), ${edges.end ? "transparent" : "#000"})`;

  const fadeStyle =
    edges.start || edges.end ? { maskImage: mask, WebkitMaskImage: mask } : undefined;

  return { ref, edges, fadeStyle };
};
