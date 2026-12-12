"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { DoubleSide, type Group, type MeshStandardMaterial, type PointLight } from "three";

type LanternProps = {
  swing?: number;
  flicker?: number;
};

export function Lantern({ swing = 0.18, flicker = 0.5 }: LanternProps) {
  const rig = useRef<Group>(null);
  const light = useRef<PointLight>(null);
  const glass = useRef<MeshStandardMaterial>(null);

  useFrame(({ clock }) => {
    if (!rig.current || !light.current || !glass.current) return;
    const t = clock.elapsedTime;

    rig.current.rotation.z = Math.sin(t * 1.2) * swing;

    // Drops out now and then, like a bad contact
    const out = Math.sin(t * 7) * Math.sin(t * 23) > 0.6;
    const level = out ? 1 - flicker : 1;
    light.current.intensity = 22 * level;
    glass.current.emissiveIntensity = 3 * level;
  });

  return (
    <group ref={rig} position={[0, 3.9, -1]}>
      <mesh position={[0, -0.6, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 1.2]} />
        <meshStandardMaterial color="#1a1a1a" />
      </mesh>
      {/* Tin shade. Unlit, the bulb sits right under it and would blow it out */}
      <mesh position={[0, -1.2, 0]}>
        <coneGeometry args={[0.17, 0.12, 8, 1, true]} />
        <meshBasicMaterial color="#2b241c" side={DoubleSide} />
      </mesh>
      <mesh position={[0, -1.28, 0]}>
        <sphereGeometry args={[0.06, 12, 8]} />
        <meshStandardMaterial ref={glass} color="#111" emissive="#ffb066" toneMapped={false} />
      </mesh>
      <pointLight ref={light} position={[0, -1.36, 0]} color="#f5a548" distance={14} castShadow />
    </group>
  );
}
