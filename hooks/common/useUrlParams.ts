import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";

type Changes = Record<string, string | number | null | undefined>;

/**
 * The page's ?params, and a way to change some of them without reloading anything.
 * Empty values are dropped from the address. `push` adds a history entry, so the
 * back button returns to what was there before.
 * Callers need a Suspense boundary (useSearchParams).
 */
export function useUrlParams() {
  const params = useSearchParams();

  const change = (changes: Changes, { push = false } = {}) => {
    // Read from the address bar: `params` may still be one change behind
    const next = new URLSearchParams(window.location.search);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, String(value));
      else next.delete(key);
    }
    const query = next.toString();
    const url = query ? `${window.location.pathname}?${query}` : window.location.pathname;
    window.history[push ? "pushState" : "replaceState"](null, "", url);
  };

  return [params, change] as const;
}

/**
 * Text for an input whose value is kept in the address. `save` runs once typing
 * pauses; the input follows the address when that changes some other way (back button, a link).
 */
export function useUrlText(inUrl: string, save: (text: string) => void, delay = 500) {
  const [text, setText] = useState(inUrl);
  const saved = useRef(inUrl);
  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  });

  useEffect(() => {
    if (inUrl === saved.current) return;
    saved.current = inUrl;
    setText(inUrl);
  }, [inUrl]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (text === saved.current) return;
      saved.current = text;
      saveRef.current(text);
    }, delay);
    return () => clearTimeout(timer);
  }, [text, delay]);

  return [text, setText] as const;
}
