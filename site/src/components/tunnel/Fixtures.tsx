"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import {
  AdditiveBlending,
  Color,
  DoubleSide,
  ShaderMaterial,
  UniformsLib,
  UniformsUtils,
  type PointLight,
  type SpriteMaterial,
} from "three";
import { BULB_Y, LAMP_X, PROPS, STREET_LAMP, buildFixtures, lampZ } from "./hardware";
import { BAY, LAMPS, LAMP_Z0, dyAt, lampCool, lampState, strike } from "./layout";
import { copperMap, galvMap, glowSprite, ironMap, pipeMap, stoneMap } from "./maps";

const POOL = 4; // real lights, handed along the tunnel as the camera moves
const LIGHT_POWER = 7;
const AMBER = new Color("#ff9b48");
const MERCURY = new Color("#5fcfae"); // old mercury lamps further down
const COLD = new Color("#0e1d19");
const HALO_WARM = new Color(1, 0.62, 0.3);
const HALO_COOL = new Color(0.4, 0.88, 0.74);

export type Clock = { start: number; still: boolean };

// mostly steady, with a short stutter every few seconds
// bad ones drop out for longer and more often
export function flicker(t: number, bad = false) {
  const period = bad ? 3.1 : 6.7;
  const cycle = t % period;
  if (cycle > period - (bad ? 1.3 : 1.1)) {
    const step = Math.floor(t * 12);
    const h = Math.abs(Math.sin(step * 91.7) * 43758.5) % 1;
    if (bad) return h > 0.7 ? 0.7 + h * 0.3 : h * 0.12;
    return h > 0.45 ? 0.85 + h * 0.15 : 0.12 + h * 0.4;
  }
  return 0.94 + Math.sin(t * 61) * 0.025 + Math.sin(t * 17.3) * 0.03;
}

function smooth(a: number, b: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

// per lamp brightness, shared by the glass, the halos, the lights and the mist
// the last slot is the street lamp past the grate
export const lampFeed = {
  power: new Float32Array(LAMPS + 1),
  cool: Float32Array.from({ length: LAMPS + 1 }, (_, k) => (k < LAMPS ? lampCool(k) : 0)),
  y: Float32Array.from({ length: LAMPS + 1 }, (_, k) => (k < LAMPS ? BULB_Y + dyAt(lampZ(k)) : STREET_LAMP[1])),
};

function feedLamps(since: number, t: number, still: boolean) {
  for (let k = 0; k < LAMPS; k++) {
    const state = lampState(k);
    if (state >= 2) {
      lampFeed.power[k] = 0;
      continue;
    }
    const p = still ? 1 : strike(since, k);
    const f = state === 1 && !still ? flicker(t + k * 2.3, lampFeed.cool[k] > 0.5) : 1;
    lampFeed.power[k] = p * p * f;
  }
  lampFeed.power[LAMPS] = still ? 1 : strike(since, -1);
}

const glassVertex = /* glsl */ `
  #include <fog_pars_vertex>
  attribute float aLamp;
  varying float vLamp;
  void main() {
    vLamp = aLamp;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const glassFragment = /* glsl */ `
  #include <fog_pars_fragment>
  uniform float uPower[${LAMPS + 1}];
  uniform float uCool[${LAMPS + 1}];
  varying float vLamp;
  void main() {
    int k = int(vLamp + 0.5);
    float p = uPower[k];
    vec3 cold = vec3(0.02, 0.05, 0.045) * 2.0;
    vec3 warm = mix(vec3(1.0, 0.52, 0.17) * 9.0, vec3(0.38, 0.9, 0.72) * 6.0, uCool[k]);
    gl_FragColor = vec4(mix(cold, warm, p), 1.0);
    #include <fog_fragment>
  }
`;

function glassMaterial() {
  return new ShaderMaterial({
    vertexShader: glassVertex,
    fragmentShader: glassFragment,
    uniforms: UniformsUtils.merge([UniformsLib.fog, { uPower: { value: null }, uCool: { value: null } }]),
    fog: true,
  });
}

// light down the examples shaft and the bare bulbs, additive so fog fades it to nothing
const glowVertex = /* glsl */ `
  attribute float aGlow;
  attribute float aTint;
  varying float vGlow;
  varying float vTint;
  varying float vDepth;
  varying float vFacing;
  void main() {
    vGlow = aGlow;
    vTint = aTint;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vDepth = -mvPosition.z;
    // soft at the silhouette so beams read as light, not glass
    vFacing = abs(dot(normalize(normalMatrix * normal), normalize(-mvPosition.xyz)));
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const glowFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uCool;
  uniform float fogDensity;
  varying float vGlow;
  varying float vTint;
  varying float vDepth;
  varying float vFacing;
  void main() {
    float fog = exp(-fogDensity * fogDensity * vDepth * vDepth);
    gl_FragColor = vec4(mix(uColor, uCool, vTint) * vGlow * fog * vFacing * vFacing, 1.0);
  }
`;

function glowMaterial() {
  return new ShaderMaterial({
    vertexShader: glowVertex,
    fragmentShader: glowFragment,
    uniforms: UniformsUtils.merge([UniformsLib.fog, { uColor: { value: new Color(1, 0.62, 0.3) }, uCool: { value: new Color(0.4, 0.9, 0.74) } }]),
    fog: true,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
  });
}

// water over the weirs: falling streaks on the sheet, broken foam where it lands
const spillVertex = /* glsl */ `
  #include <fog_pars_vertex>
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const spillFragment = /* glsl */ `
  #include <fog_pars_fragment>
  uniform float uTime;
  varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
  }
  // fades noise once it gets smaller than a pixel, else it breaks into dashes edge on
  float fine(vec2 p, float lo, float hi) {
    vec2 w = fwidth(p);
    return 1.0 - smoothstep(lo, hi, max(w.x, w.y));
  }
  void main() {
    float sheet = (1.0 - step(1.0, vUv.y)) * step(0.0, vUv.y);
    float runV = vUv.y + 1.0;
    float runUp = noise(vec2(vUv.x * 11.0, vUv.y * 6.0 - uTime * 1.6));
    runUp = smoothstep(0.5, 0.95, runUp) * runV * runV * (1.0 - step(0.0, vUv.y));
    // flat on the water so only seen edge on from the junctions, fade it early
    runUp *= fine(vec2(vUv.x * 11.0, vUv.y * 6.0), 0.1, 0.3);
    float streak = noise(vec2(vUv.x * 9.0, vUv.y * 2.0 - uTime * 2.2));
    streak = smoothstep(0.35, 0.9, streak * 0.7 + noise(vec2(vUv.x * 23.0, vUv.y * 5.0 - uTime * 3.1)) * 0.4);
    streak *= fine(vec2(vUv.x * 23.0, vUv.y * 5.0), 0.35, 0.9);
    float foamV = vUv.y - 1.0;
    float foam = noise(vec2(vUv.x * 6.0 + uTime * 0.3, foamV * 7.0 - uTime * 0.9));
    foam = smoothstep(0.45, 0.85, foam) * (1.0 - foamV) * (1.0 - foamV);
    foam *= step(1.0, vUv.y) * fine(vec2(vUv.x * 6.0, foamV * 7.0), 0.35, 0.9);
    float a = mix(foam * 0.6 + runUp * 0.5, 0.18 + streak * 0.5, sheet);
    vec3 c = mix(vec3(0.05, 0.075, 0.065), vec3(0.36, 0.4, 0.36), max(mix(foam, streak, sheet), runUp));
    gl_FragColor = vec4(c, a);
    #include <fog_fragment>
  }
`;

function spillMaterial() {
  return new ShaderMaterial({
    vertexShader: spillVertex,
    fragmentShader: spillFragment,
    uniforms: UniformsUtils.merge([UniformsLib.fog, { uTime: { value: 0 } }]),
    fog: true,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
  });
}

export function Fixtures({ clock }: { clock: RefObject<Clock> }) {
  const geo = useMemo(() => buildFixtures(), []);
  const maps = useMemo(
    () => ({ iron: ironMap(), pipe: pipeMap(), copper: copperMap(), galv: galvMap(), stone: stoneMap() }),
    [],
  );
  const glass = useMemo(() => {
    const m = glassMaterial();
    m.uniforms.uPower.value = lampFeed.power;
    m.uniforms.uCool.value = lampFeed.cool;
    return m;
  }, []);
  const glow = useMemo(() => glowMaterial(), []);
  const spill = useMemo(() => spillMaterial(), []);
  const spillMesh = useRef<{ material: ShaderMaterial } | null>(null);

  useFrame((_, delta) => {
    const m = spillMesh.current;
    if (m && !clock.current.still) m.material.uniforms.uTime.value += Math.min(delta, 0.05);
  });

  return (
    <>
      <mesh geometry={geo.iron}>
        <meshStandardMaterial map={maps.iron} bumpMap={maps.iron} bumpScale={1.5} roughness={0.62} metalness={0.45} />
      </mesh>
      <mesh geometry={geo.pipe}>
        <meshStandardMaterial map={maps.pipe} bumpMap={maps.pipe} bumpScale={2} roughness={0.5} metalness={0.3} />
      </mesh>
      <mesh geometry={geo.copper}>
        <meshStandardMaterial map={maps.copper} roughness={0.42} metalness={0.6} />
      </mesh>
      <mesh geometry={geo.galv}>
        <meshStandardMaterial map={maps.galv} roughness={0.48} metalness={0.55} />
      </mesh>
      <mesh geometry={geo.stone}>
        <meshStandardMaterial map={maps.stone} roughness={0.82} metalness={0} />
      </mesh>
      <mesh geometry={geo.void}>
        <meshBasicMaterial color="#030504" />
      </mesh>
      <mesh geometry={geo.glass} material={glass} />
      <mesh geometry={geo.glow} material={glow} renderOrder={3} />
      <mesh
        ref={(m) => {
          spillMesh.current = m as { material: ShaderMaterial } | null;
        }}
        geometry={geo.spill}
        material={spill}
        renderOrder={1}
      />
    </>
  );
}

export function LampLights({ clock }: { clock: RefObject<Clock> }) {
  const lights = useRef<(PointLight | null)[]>([]);
  const halos = useRef<(SpriteMaterial | null)[]>([]);
  const street = useRef<PointLight>(null);
  const prop = useRef<PointLight>(null);
  const glowMap = useMemo(() => glowSprite(), []);
  const lit = useMemo(() => Array.from({ length: LAMPS }, (_, k) => k).filter((k) => lampState(k) < 2), []);

  useFrame(({ camera, clock: c }) => {
    const camZ = camera.position.z;
    const t = c.elapsedTime;
    const still = clock.current.still;
    feedLamps(still ? 99 : t - clock.current.start, t, still);
    const first = Math.ceil((LAMP_Z0 - camZ - 3) / BAY);
    for (let j = 0; j < POOL; j++) {
      const light = lights.current[j];
      if (!light) continue;
      const k = first + j;
      const z = LAMP_Z0 - k * BAY;
      const ahead = camZ - z;
      const fade = smooth(-3, -1, ahead) * (1 - smooth(POOL * BAY - 9, POOL * BAY - 3, ahead));
      const on = k >= 0 && k < LAMPS;
      const p = on ? lampFeed.power[k] : 0;
      light.position.set(LAMP_X - 0.06, (on ? lampFeed.y[k] : BULB_Y) - 0.05, z);
      light.color.copy(AMBER).lerp(MERCURY, on ? lampFeed.cool[k] : 0);
      light.color.lerp(COLD, 1 - Math.min(1, p * 1.5));
      light.intensity = LIGHT_POWER * fade * p;
    }
    halos.current.forEach((h, i) => {
      if (h) h.opacity = 0.42 * lampFeed.power[lit[i]];
    });
    if (street.current) street.current.intensity = 9 * lampFeed.power[LAMPS];

    // the chamber kit light follows whichever chamber is nearest
    const l = prop.current;
    if (l) {
      let best = 0;
      PROPS.forEach((p, i) => {
        if (Math.abs(p.at[2] - camZ) < Math.abs(PROPS[best].at[2] - camZ)) best = i;
      });
      const p = PROPS[best];
      l.position.set(...p.at);
      l.color.set(p.color);
      l.distance = p.reach;
      l.intensity = p.power * Math.max(0, 1 - Math.abs(camZ - p.at[2] - 5) / 14);
    }
  });

  return (
    <>
      {Array.from({ length: POOL }, (_, j) => (
        <pointLight
          key={j}
          ref={(l) => {
            lights.current[j] = l;
          }}
          intensity={0}
          distance={11}
          decay={2}
        />
      ))}
      {lit.map((k, i) => (
        <sprite key={k} position={[LAMP_X - 0.02, lampFeed.y[k], lampZ(k)]} scale={0.9}>
          <spriteMaterial
            ref={(m) => {
              halos.current[i] = m;
            }}
            map={glowMap}
            color={HALO_WARM.clone().lerp(HALO_COOL, lampFeed.cool[k])}
            opacity={0}
            blending={AdditiveBlending}
            depthWrite={false}
            transparent
          />
        </sprite>
      ))}
      <pointLight ref={prop} intensity={0} decay={2} />
      <pointLight
        ref={street}
        position={[STREET_LAMP[0], STREET_LAMP[1] - 0.3, STREET_LAMP[2]]}
        color="#ff9b48"
        intensity={0}
        distance={14}
        decay={1.6}
      />
      <sprite position={[STREET_LAMP[0], STREET_LAMP[1], STREET_LAMP[2]]} scale={3.2}>
        <spriteMaterial
          map={glowMap}
          color={[1, 0.6, 0.28]}
          opacity={0.5}
          blending={AdditiveBlending}
          depthWrite={false}
          transparent
        />
      </sprite>
    </>
  );
}
