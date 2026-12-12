"use client";

import { MeshReflectorMaterial } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { AdditiveBlending, PlaneGeometry, RepeatWrapping, Vector2, type Mesh, type MeshBasicMaterial, type Texture } from "three";
import { BAY, GRATE_Z, LEVELS, R, STEPS, WALK_EDGE, WATER_Y, WEIR_DEPTH, dyAt, inChamber, levelAt, levelSpans, waterAt } from "./layout";

const LEFT = -WALK_EDGE - 0.05;
const RIGHT = R + 8; // runs on past the outfall
const WIDTH = RIGHT - LEFT;
const UV_M = 4.5; // metres per uv unit

const levelWater = LEVELS.map((l) => WATER_Y + l.dy + l.rise);

function flow(normal: Texture, distort: Texture, dt: number) {
  normal.offset.y += dt * 0.045;
  normal.offset.x += dt * 0.004;
  distort.offset.y += dt * 0.03;
}

function waterMaps(ripples: Texture) {
  const normal = ripples.clone();
  normal.wrapS = normal.wrapT = RepeatWrapping;
  normal.repeat.set(UV_M / 1.5, UV_M / 1.5);
  const distort = ripples.clone();
  distort.wrapS = distort.wrapT = RepeatWrapping;
  return { normal, distort };
}

// one flat sheet per floor level, laid out in the mesh's own xy plane (y is -z in the world)
function levelSheets() {
  return levelSpans.map(({ near, far: end }, i) => {
    // runs on over the weir lip so the lip never shows above the water
    const far = i < STEPS.length ? end - WEIR_DEPTH : end;
    const g = new PlaneGeometry(WIDTH, near - far);
    g.translate((LEFT + RIGHT) / 2, -(near + far) / 2, 0);
    const pos = g.getAttribute("position");
    const uv = g.getAttribute("uv");
    for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / UV_M, pos.getY(i) / UV_M);
    return g;
  });
}

// only one reflector, it moves to whichever level the camera is over
// the others get a cheap glossy sheet
export function Water({ ripples, moving, low }: { ripples: Texture; moving: boolean; low: boolean }) {
  const maps = useMemo(() => waterMaps(ripples), [ripples]);
  const sheets = useMemo(() => levelSheets(), []);
  const normalScale = useMemo(() => new Vector2(0.35, 0.35), []);
  const mirror = useRef<Mesh>(null);
  const plain = useRef<(Mesh | null)[]>([]);

  useFrame(({ camera }, delta) => {
    if (moving) flow(maps.normal, maps.distort, Math.min(delta, 0.05));
    const level = levelAt(camera.position.z - 1);
    const m = mirror.current;
    if (m && m.geometry !== sheets[level]) {
      m.geometry = sheets[level];
      m.position.y = levelWater[level];
      m.updateMatrixWorld();
    }
    plain.current.forEach((p, i) => {
      if (p) p.visible = i !== level;
    });
  }, -1);

  return (
    <>
      <mesh ref={mirror} rotation-x={-Math.PI / 2} position-y={levelWater[0]} geometry={sheets[0]}>
        <MeshReflectorMaterial
          resolution={512}
          blur={[180, 60]}
          mixBlur={0.6}
          mixStrength={3.2}
          mixContrast={1.1}
          mirror={0.85}
          depthScale={0.4}
          minDepthThreshold={0.4}
          maxDepthThreshold={1.4}
          distortion={0.35}
          distortionMap={maps.distort}
          normalMap={low ? null : maps.normal}
          normalScale={normalScale}
          color="#0b1611"
          roughness={0.28}
          metalness={0.2}
        />
      </mesh>
      {sheets.map((g, i) => (
        <mesh
          key={i}
          ref={(m) => {
            plain.current[i] = m;
          }}
          rotation-x={-Math.PI / 2}
          position-y={levelWater[i]}
          geometry={g}
          visible={i !== 0}
        >
          <meshStandardMaterial
            color="#0a1411"
            roughness={0.18}
            metalness={0.35}
            normalMap={maps.normal}
            normalScale={normalScale}
          />
        </mesh>
      ))}
    </>
  );
}

type Drop = { x: number; z: number; top: number; water: number; start: number };
const SLOTS = 3;
const G = 9.8;
const RING_FAR = 7.5; // rings are gone by this far from the camera

// occasional drops from the vault, each leaving a ring
export function Drips() {
  const drops = useRef<Drop[]>([]);
  const next = useRef(1.5);
  const dropMeshes = useRef<(Mesh | null)[]>([]);
  const rings = useRef<(Mesh | null)[]>([]);

  useFrame(({ camera, clock }) => {
    const t = clock.elapsedTime;
    const camZ = camera.position.z;

    const z = camZ - 2.5 - Math.random() * BAY * 1.6;
    if (t > next.current && !inChamber(z) && z > GRATE_Z + 1 && STEPS.every((st) => Math.abs(st - z) > 1)) {
      next.current = t + 1.2 + Math.random() * 2.8;
      const x = -1 + Math.random() * 2.8;
      const slot = drops.current.length < SLOTS ? drops.current.length : Math.floor(Math.random() * SLOTS);
      drops.current[slot] = { x, z, top: dyAt(z) + Math.sqrt(R * R - x * x) - 0.04, water: waterAt(z), start: t };
    }

    for (let i = 0; i < SLOTS; i++) {
      const d = drops.current[i];
      const drop = dropMeshes.current[i];
      const ring = rings.current[i];
      if (!drop || !ring) continue;
      if (!d) {
        drop.visible = ring.visible = false;
        continue;
      }
      const fall = Math.sqrt((2 * (d.top - d.water)) / G);
      const age = t - d.start;
      if (age < fall) {
        drop.visible = true;
        drop.position.set(d.x, d.top - 0.5 * G * age * age, d.z);
        drop.scale.set(1, 1 + Math.min(age * 3, 2.2), 1);
      } else {
        drop.visible = false;
      }
      const ra = age - fall;
      if (ra > 0 && ra < 1.6) {
        ring.visible = true;
        ring.position.set(d.x, d.water + 0.004, d.z);
        ring.scale.setScalar(0.02 + ra * 0.2);
        // far rings go thinner than a pixel and break into dashes so fade them out
        const near = Math.min(1, Math.max(0, (RING_FAR - Math.abs(camZ - d.z)) / 2.5));
        (ring.material as MeshBasicMaterial).opacity = 0.18 * (1 - ra / 1.6) ** 2 * near;
      } else {
        ring.visible = false;
      }
    }
  });

  return (
    <>
      {Array.from({ length: SLOTS }, (_, i) => (
        <group key={i}>
          <mesh
            ref={(m) => {
              dropMeshes.current[i] = m;
            }}
            visible={false}
          >
            <sphereGeometry args={[0.009, 8, 6]} />
            <meshStandardMaterial color="#1a1c18" roughness={0.08} />
          </mesh>
          <mesh
            ref={(m) => {
              rings.current[i] = m;
            }}
            rotation-x={-Math.PI / 2}
            visible={false}
          >
            <ringGeometry args={[0.9, 1, 40]} />
            <meshBasicMaterial color={[1, 0.7, 0.42]} transparent depthWrite={false} blending={AdditiveBlending} />
          </mesh>
        </group>
      ))}
    </>
  );
}
