"use client";

import { useGLTF } from "@react-three/drei";
import { Component, Suspense, useEffect, type ReactNode } from "react";
import type { Material, Mesh, Object3D } from "three";
import { useFileExists } from "./useFileExists";

// Free the GPU memory of a loaded model. Safe to call twice: three uploads the
// data again by itself if the model is drawn after a dispose.
function disposeScene(root: Object3D) {
  root.traverse((object) => {
    const mesh = object as Mesh;
    if (!mesh.isMesh) return;
    mesh.geometry.dispose();
    const materials: Material[] = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    materials.forEach((material) => material.dispose());
  });
}

function SmokeModel({ url }: { url: string }) {
  // `false` = do not use Draco, so nothing is fetched from another website.
  const gltf = useGLTF(url, false);

  useEffect(() => {
    const scene = gltf.scene;
    return () => disposeScene(scene);
  }, [gltf]);

  return <primitive object={gltf.scene} />;
}

// An error boundary has to be a class in React. If loading or reading the file
// fails, it shows the fallback (the boxes) and the page keeps working.
class LoadBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

type SmokeGlbProps = {
  url: string;
  // What to draw when the file is missing, still loading or broken.
  fallback: ReactNode;
};

// Dev only. Shows the model from `url` if the file exists, otherwise the fallback.
export default function SmokeGlb({ url, fallback }: SmokeGlbProps) {
  const exists = useFileExists(url, true);
  if (!exists) return fallback;

  return (
    <LoadBoundary fallback={fallback}>
      <Suspense fallback={fallback}>
        <SmokeModel url={url} />
      </Suspense>
    </LoadBoundary>
  );
}
