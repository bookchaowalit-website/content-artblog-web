import { preload } from "react-dom";
import "./fonts.css";

// The font files are in public/fonts, their CSS in fonts.css. The classes set the --font-* variables.
// Artist's studio type (DESIGN.md): DM Serif Display sets Latin headings and Noto Serif Thai sets Thai headings;
// Noto Sans Thai sets body text in both scripts. --font-thai comes first in the body stack, so Thai never falls back to a system font.
export const display = {
  variable: "ff-display",
  preload: ["/fonts/dm-serif-display-latin.f273cf2c.woff2"],
};

export const serifThai = {
  variable: "ff-serif-thai",
  preload: [
    "/fonts/noto-serif-thai-latin.e68b5627.woff2",
    "/fonts/noto-serif-thai-thai.5dd10d5e.woff2",
  ],
};

export const thai = {
  variable: "ff-thai",
  preload: [
    "/fonts/noto-sans-thai-latin.65739977.woff2",
    "/fonts/noto-sans-thai-thai.0558c764.woff2",
  ],
};

/** Asks for the main files before the CSS is read. Call it in the layout with the fonts the page uses. */
export function preloadFonts(...fonts: { readonly preload: readonly string[] }[]) {
  for (const href of fonts.flatMap((font) => font.preload)) {
    preload(href, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  }
}
