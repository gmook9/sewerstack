"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Color, DoubleSide, Float32BufferAttribute, PlaneGeometry, ShaderMaterial, UniformsLib, UniformsUtils, type Texture } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { lampFeed } from "./Fixtures";
import { LAMP_X } from "./hardware";
import { BAY, LAMPS, LAMP_Z0, LEVELS, R, WALK_EDGE, WATER_Y, levelSpans } from "./layout";

const vertexShader = /* glsl */ `
  #include <fog_pars_vertex>
  attribute vec2 aSpan;
  varying vec3 vW;
  varying vec2 vSpan;
  void main() {
    vSpan = aSpan;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vW = world.xyz;
    vec4 mvPosition = viewMatrix * world;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const fragmentShader = /* glsl */ `
  #include <fog_pars_fragment>
  uniform sampler2D uNoise;
  uniform float uTime;
  uniform float uOpacity;
  uniform vec3 uBase;
  uniform vec3 uWarm;
  uniform vec3 uCool;
  uniform float uPower[${LAMPS + 1}];
  uniform float uTint[${LAMPS + 1}];
  uniform float uY[${LAMPS + 1}];
  varying vec3 vW;
  varying vec2 vSpan;
  void main() {
    float a = texture2D(uNoise, vec2(vW.x / 6.0 + uTime * 0.006, vW.z / 9.0 + uTime * 0.018)).r;
    float b = texture2D(uNoise, vec2(vW.x / 3.0 - uTime * 0.01, vW.z / 4.5 + uTime * 0.03)).g;
    float d = smoothstep(0.25, 0.95, a * 0.7 + b * 0.3);
    d *= smoothstep(${(-WALK_EDGE).toFixed(2)}, ${(-WALK_EDGE + 0.6).toFixed(2)}, vW.x);
    d *= 1.0 - smoothstep(${(R - 0.9).toFixed(2)}, ${(R - 0.1).toFixed(2)}, vW.x);
    d *= smoothstep(0.8, 3.5, distance(vW, cameraPosition));
    // thin out at the steps so the layers above and below the lip do not cut off hard
    // the far fade is long too, seen from up the tunnel a short one squashes into a straight line
    d *= smoothstep(0.0, 6.0, vSpan.x - vW.z) * smoothstep(0.0, 8.0, vW.z - vSpan.y);

    // glow from the nearest lamp, only if it is lit
    float kf = floor((${LAMP_Z0.toFixed(1)} - vW.z) / ${BAY.toFixed(1)} + 0.5);
    int k = int(clamp(kf, 0.0, ${(LAMPS - 1).toFixed(1)}));
    float lz = vW.z - (${LAMP_Z0.toFixed(1)} - kf * ${BAY.toFixed(1)});
    vec3 toLamp = vec3(vW.x - ${LAMP_X.toFixed(2)}, (vW.y - uY[k]) * 1.5, lz);
    float glow = uPower[k] / (1.0 + dot(toLamp, toLamp) * 0.9);
    glow *= step(0.0, kf) * step(kf, ${(LAMPS - 1).toFixed(1)});

    gl_FragColor = vec4(uBase + mix(uWarm, uCool, uTint[k]) * glow, d * uOpacity);
    #include <fog_fragment>
  }
`;

function mistMaterial(noise: Texture, opacity: number) {
  const mat = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: UniformsUtils.merge([
      UniformsLib.fog,
      {
        uNoise: { value: null },
        uTime: { value: 0 },
        uOpacity: { value: opacity },
        uBase: { value: new Color(0.012, 0.02, 0.018) },
        uWarm: { value: new Color(1.4, 0.72, 0.3) },
        uCool: { value: new Color(0.42, 1.0, 0.8) },
        uPower: { value: null },
        uTint: { value: null },
        uY: { value: null },
      },
    ]),
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    fog: true,
  });
  mat.uniforms.uNoise.value = noise;
  mat.uniforms.uPower.value = lampFeed.power;
  mat.uniforms.uTint.value = lampFeed.cool;
  mat.uniforms.uY.value = lampFeed.y;
  return mat;
}

const LAYERS = [
  { y: 0.1, opacity: 0.24 },
  { y: 0.32, opacity: 0.15 },
  { y: 0.62, opacity: 0.09 },
];

// one flat layer per floor level, merged so each height is a single draw
function layerGeometry(above: number) {
  return mergeGeometries(
    levelSpans.map(({ near, far }, i) => {
      const g = new PlaneGeometry(R + WALK_EDGE, near - far).rotateX(-Math.PI / 2);
      // the first level has no step behind it so it never fades at the near end
      const span = [i === 0 ? near + 100 : near, far];
      const n = g.getAttribute("position").count;
      g.setAttribute("aSpan", new Float32BufferAttribute(Array.from({ length: n }, () => span).flat(), 2));
      return g.translate((R - WALK_EDGE) / 2, WATER_Y + LEVELS[i].dy + LEVELS[i].rise + above, (near + far) / 2);
    }),
  );
}

export function Mist({ noise, moving }: { noise: Texture; moving: boolean }) {
  const materials = useMemo(() => LAYERS.map((l) => mistMaterial(noise, l.opacity)), [noise]);
  const geometries = useMemo(() => LAYERS.map((l) => layerGeometry(l.y)), []);
  const meshes = useRef<({ material: ShaderMaterial } | null)[]>([]);
  const time = useRef(0);

  useFrame((_, delta) => {
    if (moving) time.current += Math.min(delta, 0.05);
    meshes.current.forEach((m, i) => {
      if (!m) return;
      m.material.uniforms.uTime.value = time.current + i * 13;
    });
  });

  return (
    <>
      {LAYERS.map((_, i) => (
        <mesh
          key={i}
          ref={(m) => {
            meshes.current[i] = m as { material: ShaderMaterial } | null;
          }}
          material={materials[i]}
          geometry={geometries[i]}
          renderOrder={2}
        />
      ))}
    </>
  );
}
