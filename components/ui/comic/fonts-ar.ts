import { Cairo, Lalezar } from "next/font/google";

// Arabic lettering (Bangers and Barlow have no Arabic letters). The CSS
// variables are set on <html> so the top bar can use them too, but the files
// aren't preloaded: a browser only downloads them when Arabic text is drawn
// with them (.ar-page, .ar-display in globals.css).
export const displayAr = Lalezar({
  subsets: ["arabic", "latin"],
  weight: "400",
  variable: "--font-display-ar",
  preload: false,
});

export const bodyAr = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["400", "600", "700"],
  variable: "--font-body-ar",
  preload: false,
});
