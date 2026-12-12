"use client";

import { useFrame } from "@react-three/fiber";
import { motion, useReducedMotion } from "motion/react";
import { useRef, useState, type RefObject } from "react";
import { Vector3 } from "three";
import { PixelIcon, type IconName } from "@/components/ui/PixelIcon";
import { Lantern } from "@/examples/Lantern";
import { shots, Shots } from "@/examples/Shots";
import { PreviewCanvas } from "./PreviewCanvas";
import type { PreviewProps } from "./types";
import { Frame, Strip } from "./ui";

// Map space: tunnel runs left to right, 10 px per metre
const S = 10;
const Z0 = 11;
const mx = (z: number) => (Z0 - z) * S;
const my = (x: number) => (x + 2.4) * S;
const offsets = shots.map((_, i) => shots.slice(0, i).reduce((sum, s) => sum + s.seconds, 0));
const total = offsets[shots.length - 1] + shots[shots.length - 1].seconds;
const icons: IconName[] = ["camera", "lamp", "drop"];

const direction = new Vector3();

// Marker, shot fill and clock all run in the render loop so Pause stops them
function Tracker({
  markerRef,
  fillRef,
  clockRef,
  active,
  elapsedRef,
  still,
}: {
  markerRef: RefObject<SVGGElement | null>;
  fillRef: RefObject<HTMLSpanElement | null>;
  clockRef: RefObject<HTMLSpanElement | null>;
  active: number;
  elapsedRef: RefObject<number>;
  still: boolean;
}) {
  useFrame(({ camera }, delta) => {
    elapsedRef.current += delta;
    const t = Math.min(shots[active].seconds, elapsedRef.current);
    if (fillRef.current && !still) fillRef.current.style.width = `${(t / shots[active].seconds) * 100}%`;
    if (clockRef.current && !still) clockRef.current.textContent = (offsets[active] + t).toFixed(1);
    if (!markerRef.current) return;
    camera.getWorldDirection(direction);
    const angle = (Math.atan2(direction.x, -direction.z) * 180) / Math.PI;
    markerRef.current.setAttribute("transform", `translate(${mx(camera.position.z)} ${my(camera.position.x)}) rotate(${angle})`);
  });
  return null;
}

// Reduced motion: hold the end frame of a shot instead of playing them
function Hold({ index }: { index: number }) {
  useFrame(({ camera }) => {
    camera.position.set(...shots[index].to);
    camera.lookAt(...shots[index].look);
  });
  return null;
}

// Striped clapper bar, drawn in chunky pixels
function Stripes({ flip = false }: { flip?: boolean }) {
  return (
    <>
      <rect width={30} height={5} fill="#0c0f11" />
      {Array.from({ length: 7 }, (_, i) => {
        const x = i * 5 - 1;
        const points = flip ? `${x},0 ${x + 2},0 ${x + 5},5 ${x + 3},5` : `${x + 3},0 ${x + 5},0 ${x + 2},5 ${x},5`;
        return <polygon key={i} points={points} fill="#cdd3cc" />;
      })}
      <rect width={30} height={1} fill="#000" fillOpacity={0.35} y={4} />
    </>
  );
}

const stepped = (t: number) => Math.floor(t * 4) / 4;

// Film slate in the letterbox. Claps on every cut, opens when paused
function Slate({ index, open }: { index: number; open: boolean }) {
  return (
    <div aria-hidden className="pointer-events-none absolute top-2 left-2 z-20 w-[76px] sm:top-3 sm:left-3 sm:w-[92px]">
      <motion.svg
        key={index}
        viewBox="0 0 30 5"
        shapeRendering="crispEdges"
        className="block w-full"
        style={{ originX: 0.04, originY: 1 }}
        initial={{ rotate: -24 }}
        animate={{ rotate: open ? -24 : 0 }}
        transition={{ duration: 0.28, ease: stepped }}
      >
        <Stripes />
      </motion.svg>
      <svg viewBox="0 0 30 5" shapeRendering="crispEdges" className="mt-px block w-full">
        <Stripes flip />
      </svg>
      <div className="flex items-end justify-between gap-1 border-2 border-t-0 border-[#070909] bg-[linear-gradient(180deg,#1a2124,#101517)] px-1.5 pt-0.5 pb-1 shadow-[inset_1px_0_0_rgb(205_211_204/0.12),inset_-1px_-1px_0_rgb(0_0_0/0.6),0_2px_0_#070909]">
        <span className="font-display text-3xl leading-none font-bold text-sodium glow sm:text-4xl">{index + 1}</span>
        <span className="pb-0.5 font-mono text-[11px] leading-none text-mist">{shots[index].name}</span>
      </div>
    </div>
  );
}

// Tiny map sprites, one char per pixel
const SPRITES = {
  camera: ["..##...", "######.", "#.##.##", "#.##.##", "######."],
  lamp: [".###.", "#####", "#####", ".###."],
};

function Sprite({ rows, x, y, fill }: { rows: readonly string[]; x: number; y: number; fill: string }) {
  return (
    <g transform={`translate(${x - rows[0].length / 2} ${y - rows.length / 2})`} fill={fill}>
      {rows.flatMap((row, j) => [...row].map((c, i) => (c === "#" ? <rect key={`${i}-${j}`} x={i} y={j} width={1} height={1} /> : null)))}
    </g>
  );
}

// Seeded so the stones sit still between renders
function seeded(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
}

const WIDTH = (Z0 + 3) * S;
const HEIGHT = 4.8 * S;
const WALL = 7;
const STONES = ["#2b302c", "#333933", "#262a27", "#3b4039"];

function wall(y0: number, seed: number) {
  const rand = seeded(seed);
  const out: { x: number; y: number; w: number; fill: string }[] = [];
  for (let row = 0; row < 2; row++) {
    let x = row ? -3 : -6;
    while (x < WIDTH + 4) {
      const w = 5 + Math.floor(rand() * 6);
      out.push({ x, y: y0 + row * 3.5, w: w - 1, fill: STONES[Math.floor(rand() * STONES.length)] });
      x += w;
    }
  }
  return out;
}

const stones = [...wall(-WALL, 3), ...wall(HEIGHT, 9)];
const grime = (() => {
  const rand = seeded(5);
  return Array.from({ length: 70 }, () => {
    const top = rand() > 0.5;
    return { x: rand() * WIDTH, y: top ? rand() * 11 : 37 + rand() * 11, s: 1 + Math.floor(rand() * 2), fill: rand() > 0.6 ? "#23301f" : "#121512" };
  });
})();

// Top down plan of the drain, like a game map
function Minimap({ active, marker, still }: { active: number; marker: RefObject<SVGGElement | null>; still: boolean }) {
  const SCALE = 1.4;
  const box = { x: -4, y: -WALL - 2, w: WIDTH + 8, h: HEIGHT + WALL * 2 + 4 };
  return (
    <div className="bevel relative w-full shrink-0 p-1.5 sm:w-auto">
      <svg
        viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`}
        width={box.w * SCALE}
        height={box.h * SCALE}
        shapeRendering="crispEdges"
        className="well block h-auto w-full sm:w-auto"
        role="img"
        aria-label={`Camera map, shot ${active + 1} of ${shots.length}`}
      >
        <defs>
          <pattern id="map-ripple" width={16} height={6} patternUnits="userSpaceOnUse">
            <rect x={1} y={1} width={4} height={1} fill="#1b3633" />
            <rect x={9} y={4} width={3} height={1} fill="#16302c" />
            {!still && <animateTransform attributeName="patternTransform" type="translate" from="0 0" to="16 0" dur="3s" repeatCount="indefinite" />}
          </pattern>
          <radialGradient id="map-lamp">
            <stop offset="0" stopColor="#f2a33a" stopOpacity={0.45} />
            <stop offset="1" stopColor="#f2a33a" stopOpacity={0} />
          </radialGradient>
          <linearGradient id="map-cone" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#f2a33a" stopOpacity={0.5} />
            <stop offset="1" stopColor="#f2a33a" stopOpacity={0} />
          </linearGradient>
        </defs>

        <rect x={box.x} y={box.y} width={box.w} height={box.h} fill="#070909" />
        {stones.map((s, i) => (
          <rect key={i} x={s.x} y={s.y} width={s.w} height={2.5} fill={s.fill} />
        ))}

        <rect x={0} y={0} width={WIDTH} height={11} fill="#1a1d1a" />
        <rect x={0} y={37} width={WIDTH} height={11} fill="#1a1d1a" />
        {grime.map((g, i) => (
          <rect key={i} x={g.x} y={g.y} width={g.s} height={g.s} fill={g.fill} />
        ))}
        <rect x={0} y={1.2} width={WIDTH} height={1.6} fill="#4a2f1c" />
        <rect x={0} y={10} width={WIDTH} height={1} fill="#3a413b" />
        <rect x={0} y={37} width={WIDTH} height={1} fill="#3a413b" />

        <rect x={0} y={11} width={WIDTH} height={26} fill="#0a1615" />
        <rect x={0} y={11} width={WIDTH} height={26} fill="url(#map-ripple)" />

        {[7.5, 3.5, -0.5].map((z) => (
          <g key={z}>
            <rect x={mx(z) - 1.5} y={-3} width={3} height={5} fill="#575c51" />
            <rect x={mx(z) - 1.5} y={46} width={3} height={5} fill="#575c51" />
            <rect x={mx(z) - 0.5} y={2} width={1} height={44} fill="#cdd3cc" fillOpacity={0.06} />
          </g>
        ))}
        <Sprite rows={["#.#", ".#.", "#.#"]} x={mx(5.2)} y={my(2.2)} fill="#c9614a" />

        <circle cx={mx(-1)} cy={my(0)} r={14} fill="url(#map-lamp)" shapeRendering="auto" />
        <Sprite rows={SPRITES.lamp} x={mx(-1)} y={my(0)} fill="#f2a33a" />

        {shots.map((shot, i) => {
          const on = i === active;
          const color = on ? "#f2a33a" : "#5a6466";
          const a = [mx(shot.from[2]), my(shot.from[0])];
          const b = [mx(shot.to[2]), my(shot.to[0])];
          const steps = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3.5));
          const labelX = a[0] + (shot.from[2] > shot.to[2] ? -9 : 7);
          const labelY = a[1] + (shot.from[0] > 0 ? 9 : -4);
          return (
            <g key={shot.name}>
              {Array.from({ length: steps + 1 }, (_, k) => (
                <rect key={k} x={a[0] + ((b[0] - a[0]) * k) / steps - 0.75} y={a[1] + ((b[1] - a[1]) * k) / steps - 0.75} width={1.5} height={1.5} fill={color} />
              ))}
              <Sprite rows={SPRITES.camera} x={a[0]} y={a[1]} fill={color} />
              <text
                x={labelX}
                y={labelY}
                fill={on ? "#f2a33a" : "#7f8984"}
                fontSize={9}
                fontWeight={700}
                fontFamily="var(--ff-display)"
                className={on ? "glow" : undefined}
              >
                {i + 1}
              </text>
            </g>
          );
        })}

        <g ref={marker}>
          <path d="M0 0 L32 -12 L32 12 Z" fill="url(#map-cone)" shapeRendering="auto" />
          <path d="M0 0 L32 -12 M0 0 L32 12" stroke="#f2a33a" strokeOpacity={0.55} strokeWidth={0.6} shapeRendering="auto" />
          <rect x={-3} y={-2.5} width={5} height={5} fill="#cdd3cc" />
          <rect x={2} y={-1.5} width={2} height={3} fill="#cdd3cc" />
        </g>
      </svg>
    </div>
  );
}

export default function ShotsPreview({ setFocus }: PreviewProps) {
  const still = useReducedMotion() ?? false;
  const marker = useRef<SVGGElement>(null);
  const fill = useRef<HTMLSpanElement>(null);
  const clock = useRef<HTMLSpanElement>(null);
  const elapsed = useRef(0);
  const [active, setActive] = useState(0);
  const [take, setTake] = useState({ key: 0, start: 0 });
  const [paused, setPaused] = useState(false);

  const jump = (i: number) => {
    elapsed.current = 0;
    setActive(i);
    setPaused(false);
    setTake((t) => ({ key: t.key + 1, start: offsets[i] + 0.001 }));
    setFocus(`shot-${i}`, true);
  };

  return (
    <>
      <Frame>
        <PreviewCanvas signal={active} paused={paused}>
          <Lantern />
          {still ? (
            <Hold index={active} />
          ) : (
            <Shots
              key={take.key}
              start={take.start}
              onCut={(i) => {
                elapsed.current = 0;
                setActive(i);
                setFocus(`shot-${i}`);
              }}
            />
          )}
          <Tracker markerRef={marker} fillRef={fill} clockRef={clock} active={active} elapsedRef={elapsed} still={still} />
        </PreviewCanvas>
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-[11] h-[7%] bg-black shadow-[0_1px_0_rgb(205_211_204/0.06)]" />
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 z-[11] h-[7%] bg-black shadow-[0_-1px_0_rgb(205_211_204/0.06)]" />
        <Slate index={active} open={paused} />
      </Frame>
      <Strip className="items-start! lg:flex-nowrap">
        <div className="flex min-w-0 flex-1 basis-64 flex-col gap-2.5">
          <div className="bevel flex items-center gap-2 self-start p-1.5">
            {!still && (
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-pressed={paused}
                aria-label={paused ? "Play" : "Pause"}
                className="btn-game size-10 min-h-0! p-0!"
              >
                <PixelIcon name={paused ? "play" : "pause"} className="size-4" />
              </button>
            )}
            <span className="well flex h-10 items-baseline gap-1.5 px-3 pt-1.5 font-display leading-7 tabular-nums">
              <span ref={clock} className="inline-block min-w-[2.6em] text-right text-2xl font-bold text-sodium glow">
                {still ? (offsets[active] + shots[active].seconds).toFixed(1) : "0.0"}
              </span>
              <span className="text-lg text-dim">/</span>
              <span className="text-lg text-silt">{total}</span>
            </span>
          </div>
          <div className="flex w-full gap-1.5" role="group" aria-label="Camera shots">
            {shots.map((shot, i) => {
              const on = i === active;
              return (
                <button
                  key={shot.name}
                  type="button"
                  onClick={() => jump(i)}
                  aria-pressed={on}
                  aria-label={`Shot ${i + 1} ${shot.name}, ${shot.seconds} seconds`}
                  style={{ flexGrow: shot.seconds }}
                  className={`group relative min-w-0 basis-0 border-2 bg-[linear-gradient(180deg,#1b2225,#111618)] p-1.5 pb-3 text-left transition-[border-color,transform] duration-[120ms] active:translate-y-px ${
                    on
                      ? "border-sodium/70 bg-[linear-gradient(180deg,#221b11,#14110c)]! shadow-[inset_0_0_14px_rgb(242_163_58/0.18),0_0_0_1px_#070909,0_3px_0_#070909]"
                      : "border-[#2c3538] shadow-[inset_1px_1px_0_rgb(205_211_204/0.08),0_0_0_1px_#070909,0_3px_0_#070909] hover:border-[#4a5357]"
                  }`}
                >
                  <span className="flex items-center justify-between gap-1">
                    <span
                      className={`grid size-7 shrink-0 place-items-center border border-[#070909] ${
                        on ? "bg-[#2a1d0c] text-sodium shadow-[inset_0_0_8px_rgb(242_163_58/0.35)]" : "bg-[#0a0d0e] text-dim group-hover:text-silt"
                      }`}
                    >
                      <PixelIcon name={icons[i]} className="size-4" />
                    </span>
                    <span className={`pr-0.5 font-display text-2xl leading-none font-bold ${on ? "text-sodium glow" : "text-silt group-hover:text-mist"}`}>{i + 1}</span>
                  </span>
                  <span className="mt-1.5 flex items-baseline justify-between gap-1 font-mono text-xs">
                    <span className={`truncate ${on ? "text-mist" : "text-silt group-hover:text-mist"}`}>{shot.name}</span>
                    <span className="text-dim">{shot.seconds}s</span>
                  </span>
                  <span aria-hidden className="absolute inset-x-1.5 bottom-1 h-1 bg-[#070909]">
                    {on && (
                      <span
                        ref={fill}
                        className="block h-full bg-[repeating-linear-gradient(90deg,#f2a33a_0_4px,transparent_4px_6px)] shadow-[0_0_6px_rgb(242_163_58/0.6)]"
                        style={{ width: still ? "100%" : "0%" }}
                      />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        <Minimap active={active} marker={marker} still={still} />
      </Strip>
    </>
  );
}
