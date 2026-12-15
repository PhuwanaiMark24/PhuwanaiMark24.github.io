"use client";

import { Canvas } from "@react-three/fiber";
import { OrbitControls, Stats } from "@react-three/drei";
import { useState } from "react";
import BlockoutBoxes from "./BlockoutBoxes";
import SmokeGlb from "./SmokeGlb";
import { SMOKE_GLB_URL, houseCamera, wantsSmokeGlb } from "./boxes";
import { tierSettings, type Tier } from "./tiers";

type HouseCanvasProps = {
  // The quality tier picked by useHouseTier. It sets the pixel ratio.
  tier: Tier;
};

// The 3D view. It runs only in the browser (HouseCanvasLoader turns SSR off).
// <Canvas> from react-three-fiber creates and destroys the WebGL renderer by
// itself, so this file adds no effect of its own.
export default function HouseCanvas({ tier }: HouseCanvasProps) {
  // Read once, when the component first appears. Safe because there is no
  // server render for this component.
  const [useSmoke] = useState(() =>
    wantsSmokeGlb(process.env.NODE_ENV, window.location.search),
  );

  const boxes = <BlockoutBoxes />;

  return (
    <div
      className="h-dvh w-full bg-bg"
      role="img"
      aria-label="A 3D preview of the house. It is still being built."
    >
      <Canvas
        dpr={tierSettings(tier).dpr}
        camera={{ position: houseCamera.position, fov: houseCamera.fov }}
      >
        {useSmoke ? <SmokeGlb url={SMOKE_GLB_URL} fallback={boxes} /> : boxes}
        <OrbitControls target={houseCamera.target} />
        {process.env.NODE_ENV === "development" && <Stats />}
      </Canvas>
    </div>
  );
}
