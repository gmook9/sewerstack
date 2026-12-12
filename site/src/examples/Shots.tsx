"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { Vector3 } from "three";

type Vec3 = [number, number, number];
type Shot = { name: string; from: Vec3; to: Vec3; look: Vec3; seconds: number };

export const shots: Shot[] = [
  { name: "wide", from: [0, 1.5, 9.5], to: [0, 1.35, 6.5], look: [0, 1.5, -8], seconds: 5 },
  { name: "lamp", from: [1.6, 0.5, 1.4], to: [1.4, 0.6, 2.2], look: [0, 2.6, -1], seconds: 4 },
  { name: "water", from: [-0.6, 0, 4.5], to: [-0.5, 0.05, 1.5], look: [0.2, 0.8, -14], seconds: 4 },
];

const total = shots.reduce((sum, shot) => sum + shot.seconds, 0);
const from = new Vector3();
const to = new Vector3();

// Eases through each shot then cuts to the next and loops
export function Shots({ start = 0, onCut }: { start?: number; onCut?: (index: number) => void }) {
  const time = useRef(start);
  const cut = useRef(-1);

  useFrame(({ camera }, delta) => {
    time.current = (time.current + delta) % total;

    let index = 0;
    let t = time.current;
    while (t > shots[index].seconds && index < shots.length - 1) {
      t -= shots[index].seconds;
      index++;
    }

    if (index !== cut.current) {
      cut.current = index;
      onCut?.(index);
    }

    const shot = shots[index];
    const k = t / shot.seconds;
    const ease = k * k * (3 - 2 * k);
    camera.position.lerpVectors(from.set(...shot.from), to.set(...shot.to), ease);
    camera.lookAt(...shot.look);
  });

  return null;
}
