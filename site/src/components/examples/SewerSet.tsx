"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  PlaneGeometry,
  UniformsLib,
  type ShaderMaterial,
  type Texture,
} from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { sewerTextures } from "./textures";

// The drain the 3D examples run in

const LENGTH = 38;
const MID = -8;
const HALF = 2.4;
const SPRING = 1.6;
const RIBS = [7.5, 3.5, -0.5, -4.5, -8.5, -12.5, -16.5, -20.5];

function Rib({ z }: { z: number }) {
  const t = sewerTextures(LENGTH);
  return (
    <group position={[0, 0, z]}>
      <mesh position={[0, SPRING, 0]} castShadow receiveShadow>
        <torusGeometry args={[HALF - 0.04, 0.13, 6, 28, Math.PI]} />
        <meshStandardMaterial {...t.rib} color="#c9c2b2" bumpScale={2} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * (HALF - 0.08), 0.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.24, 2.2, 0.3]} />
          <meshStandardMaterial {...t.rib} color="#c9c2b2" bumpScale={2} />
        </mesh>
      ))}
      <mesh position={[-HALF + 0.22, 1.35, 0]}>
        <boxGeometry args={[0.22, 0.05, 0.1]} />
        <meshStandardMaterial {...t.pipe} color="#777" metalness={0.6} />
      </mesh>
    </group>
  );
}

function Valve() {
  const t = sewerTextures(LENGTH);
  return (
    <group position={[HALF - 0.05, 0.95, 5.2]} rotation-y={-Math.PI / 2}>
      <mesh position={[0, 0, 0.08]} rotation-x={Math.PI / 2} castShadow>
        <cylinderGeometry args={[0.03, 0.03, 0.16, 8]} />
        <meshStandardMaterial {...t.pipe} metalness={0.5} />
      </mesh>
      <mesh position={[0, 0, 0.17]} castShadow>
        <torusGeometry args={[0.17, 0.022, 6, 18]} />
        <meshStandardMaterial {...t.pipe} color="#c9614a" metalness={0.4} />
      </mesh>
      {[0, Math.PI / 2].map((r) => (
        <mesh key={r} position={[0, 0, 0.17]} rotation-z={r}>
          <boxGeometry args={[0.34, 0.022, 0.022]} />
          <meshStandardMaterial {...t.pipe} color="#c9614a" metalness={0.4} />
        </mesh>
      ))}
      <mesh position={[0, -0.45, 0.06]} castShadow>
        <cylinderGeometry args={[0.07, 0.07, 0.9, 10]} />
        <meshStandardMaterial {...t.pipe} metalness={0.5} />
      </mesh>
    </group>
  );
}

// A caged bulb further down, so the tunnel has some depth
function Practical({ position }: { position: [number, number, number] }) {
  const t = sewerTextures(LENGTH);
  return (
    <group position={position}>
      <mesh>
        <boxGeometry args={[0.14, 0.2, 0.14]} />
        <meshStandardMaterial {...t.pipe} wireframe color="#444" />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.04, 10, 8]} />
        <meshBasicMaterial color={[2.2, 1.6, 0.9]} toneMapped={false} />
      </mesh>
      <pointLight color="#e9b77a" intensity={5} distance={7} position={[-0.15, -0.05, 0]} />
    </group>
  );
}

// Moths circling the lamp
const LAMP = [0, 2.55, -1];
const moths = Array.from({ length: 9 }, (_, i) => ({
  radius: 0.18 + (i % 3) * 0.12,
  speed: (i % 2 ? 1 : -1) * (1.6 + (i % 4) * 0.5),
  phase: i * 2.1,
  lift: (i % 5) * 0.06 - 0.1,
}));

function placeMoths(g: BufferGeometry, t: number) {
  const pos = g.attributes.position as BufferAttribute;
  moths.forEach((m, i) => {
    const a = t * m.speed + m.phase;
    // Jitter so they flutter instead of orbiting clean
    const r = m.radius + Math.sin(t * 9 + m.phase) * 0.04;
    pos.setXYZ(i, LAMP[0] + Math.cos(a) * r, LAMP[1] + m.lift + Math.sin(t * 5 + m.phase) * 0.07, LAMP[2] + Math.sin(a) * r);
  });
  pos.needsUpdate = true;
}

function Moths({ still }: { still: boolean }) {
  const geometry = useMemo(() => {
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(moths.length * 3), 3));
    placeMoths(g, 0);
    return g;
  }, []);

  useFrame(({ clock }) => {
    if (!still) placeMoths(geometry, clock.elapsedTime);
  });

  return (
    <points geometry={geometry}>
      <pointsMaterial size={0.03} color="#ffd9a8" transparent opacity={0.85} depthWrite={false} />
    </points>
  );
}

// Mirror shader with ripples, Fresnel and murk. Grazing views reflect, looking down shows dark water
const waterShader = {
  name: "SewerWater",
  uniforms: {
    ...UniformsLib.fog,
    color: { value: null },
    tDiffuse: { value: null },
    textureMatrix: { value: null },
    ripples: { value: null as Texture | null },
    time: { value: 0 },
  },
  vertexShader: /* glsl */ `
    uniform mat4 textureMatrix;
    varying vec4 vUv;
    varying vec3 vWorld;
    #include <fog_pars_vertex>
    void main() {
      vUv = textureMatrix * vec4(position, 1.0);
      vec4 world = modelMatrix * vec4(position, 1.0);
      vWorld = world.xyz;
      vec4 mvPosition = viewMatrix * world;
      gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform sampler2D ripples;
    uniform float time;
    varying vec4 vUv;
    varying vec3 vWorld;
    #include <fog_pars_fragment>

    // Two noise layers drifting downstream at different speeds
    float height(vec2 p) {
      float a = texture2D(ripples, p * vec2(0.5, 0.18) + vec2(0.0, time * 0.035)).r;
      float b = texture2D(ripples, p * vec2(1.3, 0.6) + vec2(time * 0.01, time * 0.07)).r;
      return a + b * 0.6;
    }

    void main() {
      vec2 p = vWorld.xz;
      float h = height(p);
      vec2 slope = vec2(height(p + vec2(0.02, 0.0)) - h, height(p + vec2(0.0, 0.02)) - h) * 50.0;

      vec3 view = normalize(cameraPosition - vWorld);
      float fresnel = 0.15 + 0.85 * pow(1.0 - clamp(view.y, 0.0, 1.0), 2.5);

      vec4 uv = vUv;
      uv.xy += slope * 0.01 * uv.w;
      vec3 reflection = texture2DProj(tDiffuse, uv).rgb * clamp(1.0 + slope.y * 0.25, 0.5, 1.6);

      vec3 murk = vec3(0.002, 0.004, 0.003) + vec3(0.003, 0.003, 0.001) * h;
      vec3 color = mix(murk, reflection * 1.3, clamp(fresnel, 0.0, 0.95));

      // Glints of the hanging lamp and the far bulb on the ripples
      vec3 normal = normalize(vec3(-slope.x * 0.12, 1.0, -slope.y * 0.12));
      vec3 mirror = reflect(-view, normal);
      float glint = pow(max(dot(mirror, normalize(vec3(0.0, 2.6, -1.0) - vWorld)), 0.0), 800.0);
      glint += 0.5 * pow(max(dot(mirror, normalize(vec3(2.2, 2.1, -7.5) - vWorld)), 0.0), 800.0);
      color += vec3(1.0, 0.55, 0.2) * glint * 0.6;

      // Scum where the water meets the walkway
      float edge = smoothstep(1.05, 1.3, abs(vWorld.x));
      float scum = smoothstep(0.55, 0.75, texture2D(ripples, p * vec2(2.0, 0.7) + vec2(0.0, time * 0.05)).r);
      color = mix(color, vec3(0.018, 0.016, 0.009), edge * (0.3 + scum * 0.6));

      gl_FragColor = vec4(color, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #include <fog_fragment>
    }
  `,
};

function Water({ still }: { still: boolean }) {
  const ref = useRef<Reflector>(null);
  const water = useMemo(() => {
    const mirror = new Reflector(new PlaneGeometry(HALF * 2, LENGTH), {
      textureWidth: 512,
      textureHeight: 512,
      clipBias: 0.003,
      multisample: 0,
      shader: waterShader,
    });
    const material = mirror.material as ShaderMaterial;
    material.fog = true;
    material.uniforms.ripples.value = sewerTextures(LENGTH).water;
    return mirror;
  }, []);

  useEffect(() => () => water.dispose(), [water]);

  useFrame((_, delta) => {
    if (still || !ref.current) return;
    (ref.current.material as ShaderMaterial).uniforms.time.value += delta;
  });

  return <primitive ref={ref} object={water} rotation-x={-Math.PI / 2} position={[0, -0.32, MID]} />;
}

export function SewerSet({ still = false }: { still?: boolean }) {
  const t = sewerTextures(LENGTH);

  return (
    <>
      <color attach="background" args={["#050707"]} />
      <fog attach="fog" args={["#050807", 2, 19]} />
      <hemisphereLight args={["#40524e", "#0c0906", 0.6]} />
      <pointLight position={[0, 2.4, -15]} color="#6fb3a2" intensity={9} distance={12} />
      <Practical position={[HALF - 0.2, 2.1, -7.5]} />

      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * HALF, 0.5, MID]} rotation-y={-side * (Math.PI / 2)} receiveShadow>
          <planeGeometry args={[LENGTH, 2.2]} />
          <meshStandardMaterial {...t.wall} color="#d6cfbf" bumpScale={2.5} />
        </mesh>
      ))}

      <mesh position={[0, SPRING, MID]} rotation-x={Math.PI / 2} receiveShadow>
        <cylinderGeometry args={[HALF, HALF, LENGTH, 28, 1, true, Math.PI / 2, Math.PI]} />
        <meshStandardMaterial {...t.vault} color="#bdb6a6" side={BackSide} bumpScale={2} />
      </mesh>

      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * 1.85, 0.1, MID]} rotation-x={-Math.PI / 2} receiveShadow>
            <planeGeometry args={[1.1, LENGTH]} />
            <meshStandardMaterial {...t.ledgeTop} color="#d2cbbb" bumpScale={1.5} />
          </mesh>
          <mesh position={[side * 1.3, -0.25, MID]} rotation-y={-side * (Math.PI / 2)} receiveShadow>
            <planeGeometry args={[LENGTH, 0.7]} />
            <meshStandardMaterial {...t.ledgeSide} color="#d2cbbb" bumpScale={1.5} />
          </mesh>
        </group>
      ))}

      <mesh position={[-HALF + 0.24, 1.42, MID]} rotation-x={Math.PI / 2} castShadow receiveShadow>
        <cylinderGeometry args={[0.11, 0.11, LENGTH, 12]} />
        <meshStandardMaterial {...t.pipe} metalness={0.55} bumpScale={1.5} />
      </mesh>
      <mesh position={[-HALF + 0.16, 1.78, MID]} rotation-x={Math.PI / 2} castShadow receiveShadow>
        <cylinderGeometry args={[0.05, 0.05, LENGTH, 8]} />
        <meshStandardMaterial {...t.pipe} color="#8fa39c" metalness={0.6} />
      </mesh>

      {RIBS.map((z) => (
        <Rib key={z} z={z} />
      ))}
      <Valve />

      <Water still={still} />
      <Moths still={still} />
    </>
  );
}
