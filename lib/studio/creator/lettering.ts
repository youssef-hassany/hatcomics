// Sound effects and titles: ready-made styles, and words to put in them.
import type { FontId, TextEffect } from "./types";

export type TextStylePreset = {
  id: string;
  label: string;
  fontFamily: FontId;
  /** Letter colour. */
  color: string;
  /** Compared with the page's short side. */
  size: number;
  /** Radians. */
  angle: number;
  /** Sizes inside are for letters 100 units tall. */
  effect: TextEffect | null;
  words: string[];
  arabic: string[];
};

const fx = (e: Partial<TextEffect>): TextEffect => ({
  outline: 5,
  outlineColor: "#111111",
  halo: 0,
  haloColor: "#ffffff",
  depth: 0,
  depthColor: "#111111",
  warp: "none",
  bend: 0,
  gradient: null,
  ...e,
});

export const TEXT_STYLES: TextStylePreset[] = [
  { id: "boom", label: "Explosion", fontFamily: "block", color: "#ffe14d", size: 0.15, angle: -0.1, effect: fx({ outline: 5, gradient: "#f4511e", depth: 9, depthColor: "#7a1010", warp: "bulge", bend: 0.45 }), words: ["BOOM!", "BLAM!", "KA-BOOM!"], arabic: ["بوووم!", "طراااخ!"] },
  { id: "pow", label: "Punch", fontFamily: "loud", color: "#e53935", size: 0.15, angle: -0.14, effect: fx({ outline: 5, outlineColor: "#ffffff", halo: 5, haloColor: "#111111", depth: 6, depthColor: "#111111" }), words: ["POW!", "BAM!", "WHAM!", "THWACK!"], arabic: ["طاااخ!", "بم!"] },
  { id: "crash", label: "Crash", fontFamily: "loud", color: "#ffffff", size: 0.14, angle: 0.08, effect: fx({ outline: 5, depth: 8, warp: "rise", bend: 0.35 }), words: ["CRASH!", "SMASH!", "SLAM!", "THUD!"], arabic: ["كراااش!", "رزع!", "دب!"] },
  { id: "zap", label: "Electric", fontFamily: "block", color: "#a5f3fc", size: 0.13, angle: -0.06, effect: fx({ outline: 5, gradient: "#3b82f6", halo: 4, haloColor: "#ffe14d", warp: "wave", bend: 0.5 }), words: ["ZAP!", "BZZZT!", "KZZZT"], arabic: ["زززت!", "بززز!"] },
  { id: "whoosh", label: "Whoosh", fontFamily: "loud", color: "#38bdf8", size: 0.13, angle: -0.08, effect: fx({ outline: 5, outlineColor: "#0c2a4d", warp: "grow", bend: 0.7 }), words: ["WHOOSH!", "SWOOSH", "ZOOM!"], arabic: ["فووووش!", "ووووش"] },
  { id: "splash", label: "Splash", fontFamily: "drip", color: "#67e8f9", size: 0.12, angle: 0.05, effect: fx({ outline: 5, outlineColor: "#0f3b66", gradient: "#2b59c3", warp: "arc", bend: 0.5 }), words: ["SPLASH!", "DRIP", "GLUG GLUG"], arabic: ["طشششش!", "طش!"] },
  { id: "scream", label: "Scream", fontFamily: "scary", color: "#ffffff", size: 0.13, angle: 0, effect: fx({ outline: 4, outlineColor: "#111111", halo: 5, haloColor: "#c0392b", warp: "grow", bend: 0.45 }), words: ["AAAAGH!", "NOOOO!", "EEEEK!"], arabic: ["آآآآه!", "لااااا!"] },
  { id: "laugh", label: "Laugh", fontFamily: "marker", color: "#111111", size: 0.09, angle: -0.1, effect: fx({ outline: 5, outlineColor: "#ffffff", warp: "wave", bend: 0.35 }), words: ["HA HA HA!", "HEE HEE", "MWAHAHA!"], arabic: ["هاهاهاها!", "ههههه"] },
  { id: "small", label: "Quiet sound", fontFamily: "hand", color: "#3f3f46", size: 0.055, angle: -0.08, effect: null, words: ["tick tock", "click", "sniff", "tap tap", "creak…"], arabic: ["تك تك", "ششش", "طق طق"] },
  { id: "sleep", label: "Snore", fontFamily: "loud", color: "#6c5ce7", size: 0.1, angle: -0.15, effect: fx({ outline: 4, outlineColor: "#ffffff", warp: "grow", bend: 0.6 }), words: ["ZZZZZ", "SNORE…"], arabic: ["خخخخخ"] },
  { id: "ring", label: "Ring", fontFamily: "robot", color: "#e53935", size: 0.09, angle: 0.06, effect: fx({ outline: 4, outlineColor: "#ffffff", halo: 3, haloColor: "#111111" }), words: ["RIIING!", "BEEP BEEP", "DING DONG"], arabic: ["ترررن!", "بيب بيب"] },
  { id: "title", label: "Comic title", fontFamily: "block", color: "#ffe14d", size: 0.13, angle: 0, effect: fx({ outline: 6, halo: 5, haloColor: "#ffffff", depth: 12, depthColor: "#c0392b", warp: "arc", bend: 0.3 }), words: ["MY COMIC", "CAPTAIN CAIRO", "THE END"], arabic: ["قصتي", "النهاية"] },
  { id: "plain", label: "Plain text", fontFamily: "comic", color: "#111111", size: 0.036, angle: 0, effect: null, words: ["Your text"], arabic: ["اكتب هنا"] },
];

export const textStyle = (id: string) => TEXT_STYLES.find((s) => s.id === id) ?? TEXT_STYLES[TEXT_STYLES.length - 1];

/** Effect sizes grow with the letters. */
export const scaleEffect = (e: TextEffect | null, fontSize: number): TextEffect | null =>
  e && {
    ...e,
    outline: (e.outline * fontSize) / 100,
    halo: (e.halo * fontSize) / 100,
    depth: (e.depth * fontSize) / 100,
  };
