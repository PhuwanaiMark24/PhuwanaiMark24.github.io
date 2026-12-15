import type { Metadata } from "next";
import HouseCanvasLoader from "@/components/house/HouseCanvasLoader";

// The 3D house (v3). Hidden until v3.0.0: no link points here, and search
// engines are told not to index it or follow anything on it (ADR-0004).
export const metadata: Metadata = {
  title: "House",
  robots: { index: false, follow: false },
};

export default function HousePage() {
  return (
    <main>
      {/* First thing a keyboard visitor reaches. It is hidden until it has focus.
          A plain link, so it works without JavaScript. */}
      <a
        href="/details"
        className="sr-only rounded-md bg-surface-2 px-4 py-2 text-text focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        Skip to the plain page
      </a>
      <HouseCanvasLoader />
    </main>
  );
}
