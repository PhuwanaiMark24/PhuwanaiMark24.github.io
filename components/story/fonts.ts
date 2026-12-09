import { Instrument_Serif, Special_Elite } from "next/font/google";

// Story-layer fonts (DESIGN-v2 exception E1). Only app/(story)/layout.tsx
// imports this file, so these fonts are not downloaded by /skip, /privacy
// or /styleguide. Both families have a single weight (400).
export const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

export const specialElite = Special_Elite({
  variable: "--font-special-elite",
  subsets: ["latin"],
  weight: "400",
});
