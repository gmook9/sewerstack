"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { MathUtils, type Mesh, type PointLight } from "three";

const PUSH_IN_SECONDS = 7;

// Starter scene. Swap it for your own
export function Intro() {
  const lamp = useRef<PointLight>(null);
  const relic = useRef<Mesh>(null);

  useFrame(({ camera, clock }, delta) => {
    const t = clock.elapsedTime;

    const shot = Math.min(t / PUSH_IN_SECONDS, 1);
    const eased = 1 - Math.pow(1 - shot, 3);
    camera.position.z = MathUtils.lerp(9, 5.5, eased);
    camera.position.x = Math.sin(t * 0.15) * 0.3;
    camera.lookAt(0, 1.1, 0);

    if (lamp.current) {
      lamp.current.intensity = 14 + Math.sin(t * 23) * Math.sin(t * 7) * 2;
    }
    if (relic.current) {
      relic.current.rotation.y += delta * 0.25;
    }
  });

  return (
    <>
      <color attach="background" args={["#0b0d10"]} />
      <fog attach="fog" args={["#0b0d10", 5, 16]} />
      <ambientLight intensity={0.08} />
      <directionalLight position={[-4, 3, -5]} intensity={0.5} color="#7d93ad" />

      <group position={[0, 3.2, 0]}>
        <mesh>
          <cylinderGeometry args={[0.01, 0.01, 2]} />
          <meshBasicMaterial color="#222" />
        </mesh>
        <mesh position={[0, -1, 0]}>
          <sphereGeometry args={[0.08, 16, 16]} />
          <meshBasicMaterial color="#ffd29a" toneMapped={false} />
        </mesh>
        <pointLight
          ref={lamp}
          position={[0, -1.1, 0]}
          color="#f2a541"
          intensity={14}
          distance={12}
          castShadow
          shadow-mapSize={[1024, 1024]}
        />
      </group>

      <mesh ref={relic} position={[0, 1, 0]} castShadow>
        <icosahedronGeometry args={[0.6, 0]} />
        <meshStandardMaterial color="#8c9196" roughness={0.45} metalness={0.6} flatShading />
      </mesh>

      <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[1, 0.4, 1]} />
        <meshStandardMaterial color="#2a2d31" roughness={0.9} />
      </mesh>

      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#15181c" roughness={0.85} />
      </mesh>
    </>
  );
}
