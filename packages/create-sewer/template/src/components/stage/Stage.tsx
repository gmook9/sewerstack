"use client";

import { Canvas } from "@react-three/fiber";
import { Bloom, EffectComposer, Noise, Vignette } from "@react-three/postprocessing";
import { Suspense, type ReactNode } from "react";

type StageProps = {
  children: ReactNode;
  /** false turns off bloom, grain and vignette */
  effects?: boolean;
};

// Full screen canvas. Put a scene inside it
export function Stage({ children, effects = true }: StageProps) {
  return (
    <Canvas
      className="absolute! inset-0"
      shadows
      dpr={[1, 2]}
      camera={{ position: [0, 1.6, 9], fov: 40, near: 0.1, far: 100 }}
      gl={{ antialias: false }}
    >
      <Suspense fallback={null}>{children}</Suspense>
      {effects && (
        <EffectComposer>
          <Bloom mipmapBlur intensity={0.8} luminanceThreshold={0.6} />
          <Noise opacity={0.05} />
          <Vignette offset={0.3} darkness={0.8} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
