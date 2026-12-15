"use client";

import dynamic from "next/dynamic";

// `ssr: false` is only allowed inside a Client Component, so this thin file
// exists just to hold it. The 3D code is downloaded only in the browser, after
// the page has arrived, and the server never tries to run WebGL.
const HouseCanvas = dynamic(() => import("./HouseCanvas"), {
  ssr: false,
  loading: () => (
    <p role="status" className="p-6 text-text-muted">
      Loading the house
    </p>
  ),
});

export default function HouseCanvasLoader() {
  return <HouseCanvas />;
}
