"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import {
  DataTexture,
  NearestFilter,
  RGBAFormat,
  ShaderMaterial,
  UniformsLib,
  UniformsUtils,
  type PointLight,
} from "three";
import type { Clock } from "./Fixtures";
import { signAt } from "./hardware";
import { JUNCTIONS, signGrid } from "./layout";

// 5x7 glyphs, only the letters the signs need
const FONT: Record<string, string> = {
  A: ".###.|#...#|#...#|#####|#...#|#...#|#...#",
  C: ".###.|#...#|#....|#....|#....|#...#|.###.",
  D: "####.|#...#|#...#|#...#|#...#|#...#|####.",
  E: "#####|#....|#....|####.|#....|#....|#####",
  F: "#####|#....|#....|####.|#....|#....|#....",
  I: ".###.|..#..|..#..|..#..|..#..|..#..|.###.",
  K: "#...#|#..#.|#.#..|##...|#.#..|#..#.|#...#",
  L: "#....|#....|#....|#....|#....|#....|#####",
  M: "#...#|##.##|#.#.#|#.#.#|#...#|#...#|#...#",
  O: ".###.|#...#|#...#|#...#|#...#|#...#|.###.",
  P: "####.|#...#|#...#|####.|#....|#....|#....",
  S: ".####|#....|#....|.###.|....#|....#|####.",
  T: "#####|..#..|..#..|..#..|..#..|..#..|..#..",
  X: "#...#|#...#|.#.#.|..#..|.#.#.|#...#|#...#",
  Y: "#...#|#...#|.#.#.|..#..|..#..|..#..|..#..",
};

function textTexture(label: string) {
  const { cols, rows } = signGrid(label);
  const data = new Uint8Array(cols * rows * 4);
  [...label].forEach((ch, i) => {
    const glyph = (FONT[ch] ?? "").split("|");
    glyph.forEach((line, r) => {
      for (let c = 0; c < 5; c++) {
        if (line[c] !== "#") continue;
        const x = 1 + i * 6 + c;
        const y = rows - 2 - r; // texture rows run bottom up
        data[(y * cols + x) * 4] = 255;
      }
    });
  });
  const tex = new DataTexture(data, cols, rows, RGBAFormat);
  tex.magFilter = tex.minFilter = NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

const vertexShader = /* glsl */ `
  #include <fog_pars_vertex>
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const fragmentShader = /* glsl */ `
  #include <fog_pars_fragment>
  uniform sampler2D uText;
  uniform vec2 uGrid;
  uniform float uPower;
  varying vec2 vUv;
  void main() {
    vec2 g = vUv * uGrid;
    vec2 cell = floor(g);
    float on = texture2D(uText, (cell + 0.5) / uGrid).r;
    float dotMask = 1.0 - smoothstep(0.3, 0.42, length(fract(g) - 0.5));
    vec3 lit = vec3(1.0, 0.5, 0.13) * 4.5;
    vec3 unlit = vec3(0.035, 0.024, 0.017);
    vec3 c = mix(vec3(0.012, 0.013, 0.012), mix(unlit, lit, on * uPower), dotMask);
    gl_FragColor = vec4(c, 1.0);
    #include <fog_fragment>
  }
`;

function signMaterial(label: string) {
  const { cols, rows } = signGrid(label);
  const mat = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: UniformsUtils.merge([UniformsLib.fog, { uText: { value: null }, uGrid: { value: [cols, rows] }, uPower: { value: 0 } }]),
    fog: true,
  });
  mat.uniforms.uText.value = textTexture(label);
  return mat;
}

// three short stutters, then steady
const POWER_ON = [0.5, 0.04, 0.85, 0.04, 1];
const STEP = 0.072;

export function signPower(started: number | null, now: number) {
  if (started === null) return 0;
  const i = Math.floor((now - started) / STEP);
  return i < 0 ? 0 : i >= POWER_ON.length ? 1 : POWER_ON[i];
}

// signs stay dark until the camera is close enough to read them
const READ_NEAR = 17;
const READ_FAR = 22;

export function Signs({ power, clock }: { power: RefObject<(number | null)[]>; clock: RefObject<Clock> }) {
  const materials = useMemo(() => JUNCTIONS.map((j) => signMaterial(j.label)), []);
  const spots = useMemo(() => JUNCTIONS.map((_, i) => signAt(i)), []);
  const meshes = useRef<({ material: ShaderMaterial } | null)[]>([]);
  const light = useRef<PointLight>(null);

  useFrame(({ camera }) => {
    const now = performance.now() / 1000;
    let best = -1;
    let bestD = Infinity;
    let bestP = 0;
    meshes.current.forEach((m, i) => {
      if (!m) return;
      const gap = camera.position.z - spots[i][2];
      const near = 1 - Math.min(1, Math.max(0, (gap - READ_NEAR) / (READ_FAR - READ_NEAR)));
      const p = (clock.current.still ? 1 : signPower(power.current[i] ?? null, now)) * near;
      m.material.uniforms.uPower.value = p;
      const d = Math.abs(gap - 3);
      if (d < bestD) {
        bestD = d;
        best = i;
        bestP = p;
      }
    });
    const l = light.current;
    if (l && best >= 0) {
      const [x, y, z] = spots[best];
      l.position.set(x, y - 0.15, z + 0.5);
      l.intensity = 2.2 * bestP * Math.max(0, 1 - bestD / 14);
    }
  });

  return (
    <>
      {JUNCTIONS.map((j, i) => {
        const { w, h } = signGrid(j.label);
        const [x, y, z] = spots[i];
        return (
          <mesh
            key={j.shaft}
            ref={(m) => {
              meshes.current[i] = m as { material: ShaderMaterial } | null;
            }}
            material={materials[i]}
            position={[x, y, z + 0.042]}
          >
            <planeGeometry args={[w, h]} />
          </mesh>
        );
      })}
      <pointLight ref={light} color="#ff9a40" intensity={0} distance={7} decay={2} />
    </>
  );
}
