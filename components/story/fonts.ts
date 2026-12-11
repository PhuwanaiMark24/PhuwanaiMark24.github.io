import { Caveat, Instrument_Serif, Special_Elite } from "next/font/google";

// Story-layer fonts (DESIGN-v2 exception E1). Only app/(story)/layout.tsx
// imports this file, so these fonts are not downloaded by /details, /privacy
// or /styleguide. Instrument Serif and Special Elite have one weight (400).
export const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

// Hand-lettered labels (DESIGN-v2 E2). Temporary: the Owner's own handwriting
// as SVG replaces it later. Variable font, so no weight is needed.
export const caveat = Caveat({
  variable: "--font-caveat",
  subsets: ["latin"],
});

export const specialElite = Special_Elite({
  variable: "--font-special-elite",
  subsets: ["latin"],
  weight: "400",
});
