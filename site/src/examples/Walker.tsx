"use client";

import { useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import type { Group } from "three";

// Which way each key moves on the floor
const KEYS: Record<string, [number, number]> = {
  KeyW: [0, -1],
  KeyA: [-1, 0],
  KeyS: [0, 1],
  KeyD: [1, 0],
};

export function Walker({ speed = 2.5 }: { speed?: number }) {
  const ref = useRef<Group>(null);
  const held = useRef(new Set<string>());
  const label = useTexture("/textures/pack.webp");

  // Keep track of which keys are down
  useEffect(() => {
    const down = (e: KeyboardEvent) => held.current.add(e.code);
    const up = (e: KeyboardEvent) => held.current.delete(e.code);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  useFrame(({ clock }, delta) => {
    const pack = ref.current;
    if (!pack) return;

    let x = 0;
    let z = 0;
    for (const key of held.current) {
      if (!KEYS[key]) continue;
      x += KEYS[key][0];
      z += KEYS[key][1];
    }

    const moving = x !== 0 || z !== 0;
    if (moving) {
      pack.position.x += x * speed * delta;
      pack.position.z += z * speed * delta;
    }

    // Wobble while it walks
    pack.rotation.z = moving ? Math.sin(clock.elapsedTime * 10) * 0.1 : 0;
  });

  return (
    <group ref={ref}>
      <mesh position={[0, 0.7, 0]} castShadow>
        <boxGeometry args={[0.62, 1.4, 0.1]} />
        {/* Sides, top and bottom are plain. Front and back get the label */}
        {[0, 1, 2, 3].map((i) => (
          <meshStandardMaterial key={i} attach={`material-${i}`} color="#b77fb0" />
        ))}
        <meshStandardMaterial attach="material-4" map={label} />
        <meshStandardMaterial attach="material-5" map={label} />
      </mesh>
      <pointLight position={[0, 2, 1]} color="#ffe2bd" intensity={8} distance={6} />
    </group>
  );
}
