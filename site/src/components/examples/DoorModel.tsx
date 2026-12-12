"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type ComponentProps } from "react";
import { BoxGeometry, CylinderGeometry, EdgesGeometry, ExtrudeGeometry, Shape, TorusGeometry, type Group, type Texture } from "three";
import { sewerTextures } from "./textures";

// Low poly stand-in for models/door.glb: an iron service door with a valve wheel
// Raw is the file as it sits in Blender, solid grey with edges. Lit is what loads in the game

const W = 1.1;
const ARCH = 1.45;

// Blender's viewport, near enough
const VIEWPORT = "#2b2b2b";
const SOLID = "#a3a3a3";
const WIRE = "#161616";

function useMaps(repeat: number) {
  return useMemo(() => {
    const t = sewerTextures(38);
    const copy = (texture: Texture) => {
      const c = texture.clone();
      c.repeat.set(repeat, repeat);
      c.needsUpdate = true;
      return c;
    };
    return {
      iron: {
        map: copy(t.pipe.map),
        bumpMap: copy(t.pipe.bumpMap),
        roughnessMap: copy(t.pipe.roughnessMap),
      },
      stone: t.ledgeTop,
    };
  }, [repeat]);
}

function slab() {
  const shape = new Shape();
  shape.moveTo(-W / 2, 0);
  shape.lineTo(W / 2, 0);
  shape.lineTo(W / 2, ARCH);
  // 5 segments, chunky like a console era mesh
  shape.absarc(0, ARCH, W / 2, 0, Math.PI, false);
  shape.lineTo(-W / 2, 0);
  return new ExtrudeGeometry(shape, {
    depth: 0.08,
    bevelEnabled: false,
    curveSegments: 5,
  });
}

// Built once and shared by every part
let built: ReturnType<typeof build> | undefined;
const parts = () => (built ??= build());

function build() {
  const geo = {
    slab: slab(),
    post: new BoxGeometry(0.12, ARCH, 0.2),
    arch: new TorusGeometry(W / 2 + 0.06, 0.07, 4, 8, Math.PI),
    strap: new BoxGeometry(W - 0.3, 0.09, 0.03),
    hinge: new CylinderGeometry(0.045, 0.045, 0.14, 6),
    rivet: new CylinderGeometry(0.022, 0.022, 0.03, 6),
    rim: new TorusGeometry(0.18, 0.024, 5, 10),
    spoke: new BoxGeometry(0.36, 0.02, 0.02),
    hub: new CylinderGeometry(0.04, 0.04, 0.08, 6),
    lamp: new BoxGeometry(0.1, 0.06, 0.06),
  };
  // Only creases, so flat faces read as quads instead of triangle fans
  const edges = {} as Record<keyof typeof geo, EdgesGeometry>;
  for (const k of Object.keys(geo) as (keyof typeof geo)[]) edges[k] = new EdgesGeometry(geo[k], 20);
  return { geo, edges };
}

type PartName = keyof ReturnType<typeof build>["geo"];

function Part({
  name,
  raw,
  look,
  ...props
}: {
  name: PartName;
  raw: boolean;
  look: ComponentProps<"meshStandardMaterial">;
} & Omit<ComponentProps<"mesh">, "geometry">) {
  const { geo, edges } = parts();
  if (!raw) {
    return (
      <mesh geometry={geo[name]} {...props}>
        <meshStandardMaterial {...look} />
      </mesh>
    );
  }
  return (
    <mesh geometry={geo[name]} {...props} castShadow={false} receiveShadow={false}>
      {/* Pushed back a hair so the edges sit on top without fighting */}
      <meshLambertMaterial color={SOLID} flatShading polygonOffset polygonOffsetFactor={1} polygonOffsetUnits={1} />
      <lineSegments geometry={edges[name]}>
        <lineBasicMaterial color={WIRE} />
      </lineSegments>
    </mesh>
  );
}

// Grid with the red X and green Y axis lines
function Floor() {
  return (
    <group>
      <gridHelper args={[12, 24, "#3d3d3d", "#3d3d3d"]} />
      <mesh position={[0, 0.001, 0]} rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.006, 0.006, 12, 3]} />
        <meshBasicMaterial color="#9c3c46" />
      </mesh>
      <mesh position={[0, 0.001, 0]} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.006, 0.006, 12, 3]} />
        <meshBasicMaterial color="#6a9a2a" />
      </mesh>
    </group>
  );
}

export function DoorModel({ raw, still }: { raw: boolean; still: boolean }) {
  const turn = useRef<Group>(null);
  const { iron, stone } = useMaps(1.2);

  useFrame((_, delta) => {
    if (!still && turn.current) turn.current.rotation.y += delta * 0.35;
  });

  const metal = (color: string, metalness = 0.55) => ({
    ...iron,
    color,
    metalness,
    roughness: 0.8,
    bumpScale: 2,
  });
  const rivets = [0.25, 0.6, 0.95, 1.3].flatMap((y) => [-1, 1].map((side) => [side * (W / 2 - 0.08), y] as const));

  return (
    <>
      {raw ? (
        <>
          <color attach="background" args={[VIEWPORT]} />
          <fog attach="fog" args={[VIEWPORT, 6, 13]} />
          <hemisphereLight args={["#ffffff", "#4a4a4a", 1.6]} />
          <directionalLight position={[2, 3, 4]} intensity={1.4} />
          <Floor />
        </>
      ) : (
        <>
          <color attach="background" args={["#050707"]} />
          <fog attach="fog" args={["#050707", 4, 9]} />
          <hemisphereLight args={["#40524e", "#0c0906", 1.2]} />
          <pointLight position={[-1.6, 2.4, 2.2]} color="#f5a548" intensity={45} distance={10} castShadow />
          <pointLight position={[1.8, 1.6, -1.8]} color="#6fb3a2" intensity={24} distance={8} />
          <mesh position={[0, -0.08, 0]} receiveShadow>
            <boxGeometry args={[2.2, 0.16, 1.4]} />
            <meshStandardMaterial {...stone} color="#9a9486" bumpScale={1.5} />
          </mesh>
        </>
      )}

      <group ref={turn} rotation-y={still ? -0.6 : 0}>
        {/* Keyed so the materials are rebuilt rather than patched */}
        <group key={raw ? "raw" : "lit"} position={[0, 0, -0.04]}>
          <Part name="slab" raw={raw} look={metal("#b8a896")} castShadow receiveShadow />

          {/* Frame */}
          {[-1, 1].map((side) => (
            <Part key={side} name="post" raw={raw} look={metal("#8e8478")} position={[side * (W / 2 + 0.06), ARCH / 2, 0.04]} castShadow />
          ))}
          <Part name="arch" raw={raw} look={metal("#8e8478")} position={[0, ARCH, 0.04]} castShadow />

          {/* Straps and hinges */}
          {[0.35, 1.15].map((y) => (
            <group key={y}>
              <Part name="strap" raw={raw} look={metal("#6f665c")} position={[-0.12, y, 0.1]} castShadow />
              <Part name="hinge" raw={raw} look={metal("#6f665c")} position={[-W / 2 + 0.02, y, 0.1]} rotation-x={Math.PI / 2} />
            </group>
          ))}

          {rivets.map(([x, y]) => (
            <Part key={`${x}${y}`} name="rivet" raw={raw} look={metal("#9a8e80")} position={[x, y, 0.09]} rotation-x={Math.PI / 2} />
          ))}

          {/* Valve wheel, gone green */}
          <group position={[0.2, 0.78, 0.14]}>
            <Part name="rim" raw={raw} look={metal("#6fb3a2", 0.4)} />
            {[0, Math.PI / 3, (2 * Math.PI) / 3].map((r) => (
              <Part key={r} name="spoke" raw={raw} look={metal("#6fb3a2", 0.4)} rotation-z={r} />
            ))}
            <Part name="hub" raw={raw} look={metal("#6f665c")} position={[0, 0, -0.03]} rotation-x={Math.PI / 2} />
          </group>

          {/* Little lamp sat on top of the arch */}
          {raw ? (
            <Part name="lamp" raw look={{}} position={[0, ARCH + W / 2 + 0.16, 0.08]} />
          ) : (
            <>
              <mesh position={[0, ARCH + W / 2 + 0.16, 0.08]}>
                <boxGeometry args={[0.1, 0.06, 0.06]} />
                <meshBasicMaterial color={[2.4, 1.5, 0.6]} toneMapped={false} />
              </mesh>
              <pointLight position={[0, ARCH + W / 2 + 0.1, 0.3]} color="#f5a548" intensity={1.2} distance={1.4} />
            </>
          )}
        </group>
      </group>
    </>
  );
}
