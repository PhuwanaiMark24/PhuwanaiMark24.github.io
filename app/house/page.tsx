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
      <HouseCanvasLoader />
    </main>
  );
}
