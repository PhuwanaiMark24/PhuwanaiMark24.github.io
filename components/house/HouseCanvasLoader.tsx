"use client";

import dynamic from "next/dynamic";
import HouseFallback from "./HouseFallback";
import { useHouseTier } from "./useHouseTier";

// `ssr: false` is only allowed inside a Client Component, so this thin file
// exists just to hold it. The 3D code is downloaded only in the browser, after
// the page has arrived, and the server never tries to run WebGL.
const HouseCanvas = dynamic(() => import("./HouseCanvas"), {
  ssr: false,
  loading: () => <HouseFallback state="loading" />,
});

// Decides what to show. `dynamic` downloads the 3D code only when <HouseCanvas />
// is rendered, so on the `none` tier that code is never fetched.
export default function HouseCanvasLoader() {
  const tier = useHouseTier();

  if (tier === "checking") return <HouseFallback state="loading" />;
  if (tier === "none") return <HouseFallback state="none" />;
  return <HouseCanvas tier={tier} />;
}
