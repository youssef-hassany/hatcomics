import { useEffect, useRef } from "react";

interface Options {
  /** False while loading, after a failure and at the end of the list. */
  canLoad: boolean;
  load: () => unknown;
  /** How far before the end to start loading. */
  margin?: string;
}

/**
 * Loads more when the end of a list comes near. Put `endRef` on an element after
 * the list, and `scrollRef` on the box that scrolls if it isn't the page itself.
 * Watching starts again after each page, so a short page loads the next one too.
 */
export function useLoadMore({ canLoad, load, margin = "300px" }: Options) {
  const endRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const loadRef = useRef(load);
  useEffect(() => {
    loadRef.current = load;
  });

  useEffect(() => {
    const end = endRef.current;
    if (!end || !canLoad) return;
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && loadRef.current(), {
      root: scrollRef.current,
      rootMargin: margin,
    });
    observer.observe(end);
    return () => observer.disconnect();
  }, [canLoad, margin]);

  return { endRef, scrollRef };
}
