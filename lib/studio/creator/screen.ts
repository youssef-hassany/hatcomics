// Which layout the editor uses. The sizes are Tailwind's `md` and `xl`.

/** Phones: the library and the settings come up from the bottom, over the page. */
export const SMALL = "(width < 48rem)";
/** Room for the library and the settings beside the page, both at once. */
export const WIDE = "(width >= 80rem)";

const matches = (query: string) => typeof window !== "undefined" && window.matchMedia(query).matches;

export const isSmall = () => matches(SMALL);

/** Fingers instead of a mouse. */
export const TOUCH = matches("(pointer: coarse)");
export const TAP = TOUCH ? "Tap" : "Click";

const MAC = typeof window !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);
/** Names of keys as they are on this keyboard: "Ctrl Z" is "⌘ Z" on a Mac. */
export const keyNames = (text: string) => (MAC ? text.replace(/\bCtrl\b/g, "⌘").replace(/\bAlt\b/g, "Option").replace(/\bDel\b/g, "⌫") : text);
