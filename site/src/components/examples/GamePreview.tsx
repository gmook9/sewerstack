"use client";

import { useEffect, useMemo, useState } from "react";
import type { Texture } from "three";
import { Walker } from "@/examples/Walker";
import { PreviewCanvas } from "./PreviewCanvas";
import { sewerTextures } from "./textures";
import type { PreviewProps } from "./types";
import { Frame, literal, Slider, Strip, Usage } from "./ui";

// Brick floor for the walker, fading into the dark
function Floor() {
  const maps = useMemo(() => {
    const copy = (texture: Texture) => {
      const c = texture.clone();
      c.repeat.set(5, 5);
      c.needsUpdate = true;
      return c;
    };
    const { vault } = sewerTextures(38);
    return { map: copy(vault.map), bumpMap: copy(vault.bumpMap), roughnessMap: copy(vault.roughnessMap) };
  }, []);

  // Copies aren't shared, free them when the tab closes
  useEffect(() => () => Object.values(maps).forEach((texture) => texture.dispose()), [maps]);

  return (
    <>
      <fog attach="fog" args={["#050807", 5, 12]} />
      <hemisphereLight args={["#40524e", "#0c0906", 0.5]} />
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial {...maps} color="#8d8778" bumpScale={2} />
      </mesh>
    </>
  );
}

const PAD = [
  { code: "KeyW", label: "W", place: "col-start-2" },
  { code: "KeyA", label: "A", place: "col-start-1 row-start-2" },
  { code: "KeyS", label: "S", place: "col-start-2 row-start-2" },
  { code: "KeyD", label: "D", place: "col-start-3 row-start-2" },
];

// Same events the keyboard sends, so phones can walk too
const send = (type: "keydown" | "keyup", code: string) => window.dispatchEvent(new KeyboardEvent(type, { code }));

// Keys that are down right now, so the caps can sink
function useDownKeys() {
  const [down, setDown] = useState<string[]>([]);
  useEffect(() => {
    const press = (e: KeyboardEvent) => setDown((d) => (d.includes(e.code) ? d : [...d, e.code]));
    const release = (e: KeyboardEvent) => setDown((d) => d.filter((code) => code !== e.code));
    window.addEventListener("keydown", press);
    window.addEventListener("keyup", release);
    return () => {
      window.removeEventListener("keydown", press);
      window.removeEventListener("keyup", release);
    };
  }, []);
  return down;
}

export default function GamePreview({ example, values, setValue, setFocus }: PreviewProps) {
  const [speed] = example.knobs;
  const down = useDownKeys();

  return (
    <>
      <Frame>
        <div className="absolute inset-0" onPointerEnter={() => setFocus("move", true)}>
          <PreviewCanvas set={false} live camera={[0, 5.5, 6.5]} look={[0, 0, 0]} signal={values.speed}>
            <Floor />
            <Walker speed={values.speed} />
          </PreviewCanvas>
        </div>
      </Frame>
      <Strip>
        {/* Old beige keyboard keys */}
        <div role="group" aria-label="Walk" className="grid grid-cols-3 gap-0.5 border border-[#070909] bg-[#0b0e0f] p-1.5 shadow-[inset_0_2px_0_rgb(0_0_0/0.6)]">
          {PAD.map((key) => (
            <button
              key={key.code}
              type="button"
              aria-label={`Walk ${key.label}`}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                send("keydown", key.code);
                setFocus("keys", true);
              }}
              onPointerUp={() => send("keyup", key.code)}
              onPointerCancel={() => send("keyup", key.code)}
              onContextMenu={(e) => e.preventDefault()}
              style={{ backgroundImage: "url(/textures/key.png)" }}
              className={`size-12 touch-none bg-size-[100%_100%] pt-1.5 pl-2.5 text-left align-top font-title text-sm leading-none font-black text-[#4a3a22] select-none [image-rendering:pixelated] ${
                down.includes(key.code) ? "translate-y-[3px] brightness-75" : "shadow-[0_3px_0_#3b2f1d,0_4px_0_#070909] hover:brightness-110"
              } ${key.place}`}
            >
              <span className="block -translate-y-0.5">{key.label}</span>
            </button>
          ))}
        </div>
        <Slider knob={speed} value={values.speed} onChange={(v) => setValue("speed", v)} onFocus={() => setFocus("speed", true)} />
        <Usage>
          &lt;Walker speed={"{"}
          <span className="text-mist">{literal(speed, values.speed)}</span>
          {"}"} /&gt;
        </Usage>
      </Strip>
    </>
  );
}
