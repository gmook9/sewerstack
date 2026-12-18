"use client";

import "@/lib/threeConsole";
import { Canvas, useThree } from "@react-three/fiber";
import { Bloom, EffectComposer, Noise, Vignette } from "@react-three/postprocessing";
import { useReducedMotion } from "motion/react";
import { Suspense, useContext, useEffect, type ReactNode } from "react";
import { SewerSet } from "./SewerSet";
import { Near, useOnScreen } from "./ui";

type Vec3 = [number, number, number];

// New frame when `signal` changes, for the paused loop
function Redraw({ signal }: { signal: unknown }) {
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    invalidate();
  }, [invalidate, signal]);
  return null;
}

// Built on the template's <Stage> effects, darker and grainier to suit the drain
export function PreviewCanvas({
  children,
  camera = [0, 0.9, 9],
  look = [0, -0.3, -4],
  signal,
  paused = false,
  set = true,
  live = false,
}: {
  children: ReactNode;
  camera?: Vec3;
  look?: Vec3;
  signal?: unknown;
  paused?: boolean;
  // false leaves out the drain, for a plain backdrop
  set?: boolean;
  // Keeps running with reduced motion, for things the player moves
  live?: boolean;
}) {
  const still = useReducedMotion() ?? false;
  const near = useContext(Near);
  const onScreen = useOnScreen();

  if (!near) return null;

  return (
    <Canvas
      shadows="percentage"
      dpr={[1, 1.75]}
      frameloop={onScreen ? ((still && !live) || paused ? "demand" : "always") : "never"}
      camera={{ position: camera, fov: 40, near: 0.05, far: 60 }}
      gl={{ antialias: false }}
      onCreated={({ camera: cam }) => {
        cam.lookAt(...look);
      }}
    >
      <Suspense fallback={null}>
        {set && <SewerSet still={still} />}
        {children}
      </Suspense>
      <Redraw signal={`${signal} ${onScreen}`} />
      <EffectComposer multisampling={0}>
        <Bloom mipmapBlur intensity={0.8} luminanceThreshold={0.6} luminanceSmoothing={0.3} />
        <Noise premultiply opacity={0.5} />
        <Vignette offset={0.25} darkness={0.85} />
      </EffectComposer>
    </Canvas>
  );
}
