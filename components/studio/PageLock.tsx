"use client";

import { useLayoutEffect, useRef } from "react";

// Both `html` and `body`, because anything back there that is wider than the
// screen makes tablets widen everything and cut off what's on top. The site's
// bars come before `main`. So do messages, but those stay.
const css = "html,body{overflow:hidden!important}body>:has(~main):not([aria-live]){visibility:hidden}";

/**
 * Render this inside anything that fills the screen: it holds the page behind
 * it still, and keeps the keyboard and screen readers out of it.
 */
export function PageLock() {
  const style = useRef<HTMLStyleElement>(null);
  useLayoutEffect(() => {
    const behind: Element[] = [];
    for (let e = style.current?.parentElement; e?.parentElement && e.tagName !== "MAIN"; e = e.parentElement) {
      for (const other of e.parentElement.children) if (other !== e && !other.hasAttribute("inert")) behind.push(other);
    }
    behind.forEach((e) => e.setAttribute("inert", ""));
    return () => behind.forEach((e) => e.removeAttribute("inert"));
  }, []);
  return <style ref={style}>{css}</style>;
}
