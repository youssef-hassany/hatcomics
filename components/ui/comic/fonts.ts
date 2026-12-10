import { Bangers, Barlow } from "next/font/google";

// Comic lettering: headlines, buttons, badges, titles
export const display = Bangers({ subsets: ["latin"], weight: "400" });

// Reading text: paragraphs, forms, UI copy
export const body = Barlow({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});
