"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { createDrain, type Drain } from "./drainAudio";
import type { PreviewProps } from "./types";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { Frame, Strip, useOnScreen } from "./ui";

const ZOMBIE = "#6fb3a2";
const SHOT = "#f2a33a";

// 12x12 sprites, same grid as PixelIcon
const SPRITES = {
  skull: [
    "............",
    "...######...",
    "..########..",
    ".##########.",
    ".##..##..##.",
    ".##..##..##.",
    ".####..####.",
    "..########..",
    "...#.##.#...",
    "...######...",
    "............",
    "............",
  ],
};

// Too fine for the 12x12 grid, so the bullet is a vector
function Bullet({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 12 24" aria-hidden className={`shrink-0 fill-current ${className}`}>
      <path d="M3.2 9.6Q3.2 3.6 6 1Q8.8 3.6 8.8 9.6Z" />
      <rect x="3" y="10.6" width="6" height="9.2" opacity=".78" />
      <rect x="2.2" y="20.6" width="7.6" height="2.4" />
    </svg>
  );
}

type SpriteName = keyof typeof SPRITES | "bullet";

function Sprite({ name, className = "size-3" }: { name: SpriteName; className?: string }) {
  if (name === "bullet") return <Bullet className={className} />;
  const cells: { x: number; y: number }[] = [];
  SPRITES[name].forEach((row, y) => {
    for (let x = 0; x < 12; x++) if (row[x] === "#") cells.push({ x, y });
  });
  return (
    <svg viewBox="0 0 12 12" aria-hidden shapeRendering="crispEdges" className={`shrink-0 fill-current ${className}`}>
      {cells.map(({ x, y }) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} />
      ))}
    </svg>
  );
}

function peak(samples: Float32Array<ArrayBuffer>) {
  let max = 0;
  for (const s of samples) max = Math.max(max, Math.abs(s));
  return max;
}

// Meter shows whole segments only
const cut = (level: number) => `inset(0 ${100 - Math.round(level * 10) * 10}% 0 0)`;

// Needle pivot and length on the 64px meter face, and its swing in degrees
const PIVOT = { x: 32, y: 38 };
const REACH = 23;
const SWING = 180;

// Needle angle for a volume, first tick to last
const angle = (volume: number) => -SWING / 2 + volume * SWING;

type Out = RefObject<HTMLDivElement | null>;
type Rows = {
  zombies: Out;
  gunshot: Out;
  volume: RefObject<HTMLSpanElement | null>;
  needle: RefObject<SVGGElement | null>;
};

// Lights a track row and fills its meter
function meter(row: HTMLDivElement | null, level: number) {
  if (!row) return;
  row.dataset.on = level > 0.12 ? "1" : "0";
  const bar = row.querySelector<HTMLElement>("[data-meter]");
  if (bar) bar.style.clipPath = cut(level);
}

// Plots one channel as a chunky stepped trace
function trace(g: CanvasRenderingContext2D, samples: Float32Array<ArrayBuffer>, w: number, h: number, gain: number, color: string) {
  // A third of the buffer across the screen reads as a wave, not noise
  const span = samples.length / 3;
  const step = 3;
  g.beginPath();
  for (let x = 0; x <= w; x += step) {
    const s = samples[Math.floor((x / w) * (span - 1))];
    const y = Math.round((h / 2 - s * gain * h * 0.42) / 2) * 2;
    if (x === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.strokeStyle = color;
  g.shadowColor = color;
  g.shadowBlur = 10;
  g.lineWidth = 2;
  g.lineJoin = "miter";
  g.stroke();
}

// Oscilloscope tube. Traces fade out slowly like real phosphor
// Also drives the track list and the volume dial under the screen
function Scope({ drain, rows }: { drain: Drain | null; rows: Rows }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const onScreen = useOnScreen();

  useEffect(() => {
    if (!onScreen) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fps = still ? 6 : 30;
    const zombies = new Float32Array(1024);
    const shots = new Float32Array(1024);
    const vu = { zombies: 0, shot: 0 };
    let frame = 0;
    let last = 0;

    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      if (now - last < 1000 / fps) return;
      last = now;
      const el = canvas.current;
      if (!el) return;

      const ratio = Math.min(window.devicePixelRatio, 2);
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (el.width !== Math.round(w * ratio) || el.height !== Math.round(h * ratio)) {
        el.width = Math.round(w * ratio);
        el.height = Math.round(h * ratio);
      }
      const g = el.getContext("2d")!;
      g.setTransform(ratio, 0, 0, ratio, 0, 0);

      // Fade the last frame instead of clearing it, no afterglow when motion is reduced
      g.globalCompositeOperation = "destination-out";
      g.fillStyle = `rgb(0 0 0 / ${still ? 1 : 0.38})`;
      g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = "source-over";

      if (drain) {
        drain.analyser.getFloatTimeDomainData(zombies);
        drain.shotAnalyser.getFloatTimeDomainData(shots);
      } else {
        zombies.fill(0);
        shots.fill(0);
      }
      const z = Math.min(1, peak(zombies) * 1.5);
      const s = Math.min(1, peak(shots) * 1.3);

      // Muzzle flash lights the whole tube for a frame
      if (s > 0.8) {
        g.fillStyle = "rgb(242 163 58 / 0.08)";
        g.fillRect(0, 0, w, h);
      }
      trace(g, zombies, w, h, 1.6, drain ? ZOMBIE : "#2f5550");
      if (s > 0.02) trace(g, shots, w, h, 0.9, SHOT);
      g.shadowBlur = 0;

      // Meters fall slowly so short hits stay readable
      vu.zombies = Math.max(z, vu.zombies * 0.8);
      vu.shot = Math.max(s, vu.shot * 0.8);
      meter(rows.zombies.current, vu.zombies);
      meter(rows.gunshot.current, vu.shot);
      const volume = drain?.volume() ?? 0;
      if (rows.volume.current) rows.volume.current.textContent = volume.toFixed(2);
      rows.needle.current?.style.setProperty("rotate", `${angle(volume)}deg`);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [drain, onScreen, rows]);

  return (
    <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,#0d1a18_0%,#070c0c_62%,#030505_100%)]">
      {/* Graticule: 10 by 8 divisions with a ticked centre cross */}
      <div className="absolute inset-[6%_4%] border border-[rgb(111_179_162/0.14)] bg-[linear-gradient(90deg,rgb(111_179_162/0.09)_1px,transparent_1px),linear-gradient(180deg,rgb(111_179_162/0.09)_1px,transparent_1px)] bg-size-[10%_12.5%]">
        <span className="absolute inset-x-0 top-1/2 h-[5px] -translate-y-1/2 bg-[repeating-linear-gradient(90deg,rgb(111_179_162/0.22)_0_1px,transparent_1px_2%)]" />
        <span className="absolute inset-y-0 left-1/2 w-[5px] -translate-x-1/2 bg-[repeating-linear-gradient(180deg,rgb(111_179_162/0.22)_0_1px,transparent_1px_2.5%)]" />
      </div>
      <canvas ref={canvas} className="absolute inset-0 size-full" />
      {/* Glass: a soft reflection and darker curved edges */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_40%_at_28%_12%,rgb(205_211_204/0.06),transparent_70%),radial-gradient(ellipse_at_center,transparent_55%,rgb(0_0_0/0.55)_100%)]" />
    </div>
  );
}

const segments = "repeating-linear-gradient(90deg,var(--c) 0 calc(10% - 2px),transparent calc(10% - 2px) 10%)";

// One line of the sound test menu. The cursor sits on it while it plays
function Track({ row, sprite, file, kind, color }: { row: Out; sprite: SpriteName; file: string; kind: string; color: string }) {
  return (
    <div
      ref={row}
      data-on="0"
      style={{ "--c": color } as React.CSSProperties}
      className="group relative flex min-w-0 items-center gap-2 py-0.5 pr-2 pl-1.5 sm:py-1 max-[359px]:gap-1.5"
    >
      <span className="absolute inset-0 bg-[linear-gradient(90deg,color-mix(in_srgb,var(--c)_22%,transparent),color-mix(in_srgb,var(--c)_6%,transparent)_60%,transparent)] opacity-0 shadow-[inset_0_1px_0_color-mix(in_srgb,var(--c)_35%,transparent),inset_0_-1px_0_color-mix(in_srgb,var(--c)_35%,transparent)] transition-opacity duration-[120ms] group-data-[on=1]:opacity-100" />
      <PixelIcon name="play" className="relative size-2.5 text-(--c) opacity-0 transition-opacity duration-[120ms] group-data-[on=1]:opacity-100" />
      <Sprite name={sprite} className="relative size-4 text-[#34403f] transition-colors duration-[120ms] group-data-[on=1]:text-(--c)" />
      <span className="relative flex min-w-0 shrink-0 items-baseline leading-none">
        <span className="font-display text-lg font-bold text-[#56625f] transition-[color,text-shadow] duration-[120ms] group-data-[on=1]:text-(--c) group-data-[on=1]:[text-shadow:0_0_10px_var(--c)] max-[359px]:text-base">
          {file}
        </span>
        <span className="font-mono text-xs text-[#3c4746]">.ogg</span>
      </span>
      <span className="relative shrink-0 border border-current px-1 pt-px font-title text-[12px] leading-[15px] font-extrabold tracking-[0.12em] text-[#3c4746] uppercase transition-colors duration-[120ms] group-data-[on=1]:text-(--c) max-[359px]:hidden">
        {kind}
      </span>
      <span aria-hidden className="relative ml-auto h-2.5 w-16 shrink-0 sm:w-28" style={{ "--c": "#1a2524", backgroundImage: segments } as React.CSSProperties}>
        <span
          data-meter
          className="absolute inset-0"
          style={{ "--c": color, backgroundImage: segments, clipPath: cut(0), filter: `drop-shadow(0 0 3px ${color})` } as React.CSSProperties}
        />
      </span>
    </div>
  );
}

const tex = (name: string) => `url(/textures/sound/${name}.png)`;

// A texture stretched over its box, kept blocky
function Tex({ name, className = "" }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={`block bg-size-[100%_100%] [image-rendering:pixelated] ${className}`}
      style={{ backgroundImage: tex(name) }}
    />
  );
}

const lamp = "font-title text-[13px] leading-none font-black tracking-[0.14em]";

// Every control sits on the same square, with a label row over it and one under it
const square = "relative block size-24 shrink-0 drop-shadow-[0_3px_0_#070909] sm:size-28 max-[359px]:size-20";
const column = "relative flex shrink-0 flex-col items-center gap-1.5";
const top = "flex h-4 items-center gap-1.5";
const bottom = "flex h-6 items-center";

// Heavy lever switch on a bolted plate. Flips the component on and off
function Toggle({ on, onClick }: { on: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      aria-label={on ? "Unmount Drain" : "Mount Drain"}
      className={`group ${column} cursor-pointer outline-offset-2`}
    >
      <span className={top}>
        <span className={`size-2.5 border border-[#070909] ${on ? "bg-verdigris shadow-[0_0_10px_#6fb3a2,inset_1px_1px_0_#c8f0e4]" : "bg-[#1a2224] shadow-[inset_1px_1px_0_rgb(0_0_0/0.6)]"}`} />
        <span className={`${lamp} ${on ? "text-verdigris glow" : "text-[#4a5457]"}`}>ON</span>
      </span>
      {/* The arm's hinge sits on the middle of the slot */}
      <span className={square}>
        <Tex name="plate" className="absolute inset-0" />
        <Tex
          name="arm"
          className={`absolute top-[2.1%] left-[41.7%] h-1/2 w-[16.7%] origin-[50%_91.7%] drop-shadow-[1px_1px_0_#070909] group-hover:brightness-125 ${on ? "" : "rotate-180"}`}
        />
      </span>
      <span className={`${bottom} ${lamp} ${on ? "text-[#4a5457]" : "text-silt"}`}>OFF</span>
    </button>
  );
}

// Old needle meter for the loop's volume, with the exact value under it
function Dial({ on, needle, readout }: { on: boolean; needle: Rows["needle"]; readout: Rows["volume"] }) {
  return (
    <div className={column}>
      <span className={`${top} ${lamp} ${on ? "text-sodium" : "text-[#4a5457]"}`}>VOL</span>
      <span className={square}>
        {/* The face goes dark when the lamp behind it is off */}
        <Tex name="meter" className={`absolute inset-0 ${on ? "" : "brightness-[.45] saturate-50"}`} />
        <svg viewBox="0 0 64 64" aria-hidden shapeRendering="crispEdges" className="absolute inset-0 size-full">
          <g
            ref={needle}
            style={{ transformOrigin: `${PIVOT.x}px ${PIVOT.y}px`, rotate: `${angle(0)}deg` }}
            className="transition-[rotate] duration-[160ms] ease-linear motion-reduce:transition-none"
          >
            <rect x={PIVOT.x - 0.5} y={PIVOT.y - REACH} width={1} height={REACH} fill={on ? "#1a0f04" : "#2a241c"} />
            <rect x={PIVOT.x - 0.5} y={PIVOT.y - REACH} width={1} height={6} fill={on ? "#b8331f" : "#3a2420"} />
          </g>
          {/* Cap over the pivot */}
          <rect x={PIVOT.x - 3} y={PIVOT.y - 3} width={6} height={5} fill="#0a0807" />
          <rect x={PIVOT.x - 2} y={PIVOT.y - 2} width={4} height={1} fill="#4a4336" />
        </svg>
      </span>
      {/* LCD with unlit segments behind the value */}
      <span className={`${bottom} well relative w-full justify-center font-display text-xl font-bold tabular-nums`}>
        <span aria-hidden className="absolute inset-0 text-center leading-6 text-[#26221a]">
          8.88
        </span>
        <span ref={readout} className={`relative leading-6 ${on ? "text-sodium glow" : "text-[#3a342a]"}`}>
          0.00
        </span>
      </span>
    </div>
  );
}

// Arcade button in a bolted housing. The cap is cut from the same texture so it can sink
function FireButton({ on, button, onClick }: { on: boolean; button: RefObject<HTMLButtonElement | null>; onClick: () => void }) {
  return (
    <span className={column}>
      <span className={`${top} ${lamp} ${on ? "text-sodium" : "text-[#4a5457]"}`}>SHOT</span>
      <span className={square}>
        <Tex name="button" className="absolute inset-0" />
        {/* Dark hole under the cap */}
        <span className="absolute inset-[14.3%] bg-[#070505]" />
        <button
          ref={button}
          type="button"
          onClick={onClick}
          disabled={!on}
          className="absolute inset-[14.3%] flex cursor-pointer flex-col items-center justify-center gap-1 bg-size-[140%_140%] bg-center text-[#2a1404] [image-rendering:pixelated] enabled:hover:brightness-110 enabled:active:translate-y-[3px] enabled:active:brightness-125 enabled:active:drop-shadow-[0_0_12px_#f2a33a] disabled:cursor-default disabled:brightness-[.4] disabled:grayscale-[.85]"
          style={{ backgroundImage: tex("button") }}
        >
          <Sprite name="bullet" className="h-6 w-3 mix-blend-multiply sm:h-7 sm:w-3.5 max-[359px]:h-5" />
          <span className="font-title text-lg leading-none font-black tracking-[0.16em] mix-blend-multiply sm:text-xl max-[359px]:text-base">FIRE</span>
        </button>
      </span>
      <span className={bottom} />
    </span>
  );
}

// Rusty perforated steel behind the whole control strip, darkened so the controls stand out
function Backing() {
  return (
    <span
      aria-hidden
      className="absolute inset-0 bg-size-[auto,96px_96px] shadow-[inset_0_3px_0_rgb(0_0_0/0.5),inset_0_-2px_0_rgb(0_0_0/0.4)] [image-rendering:pixelated]"
      style={{ backgroundImage: `linear-gradient(rgb(5 8 8 / 0.55), rgb(5 8 8 / 0.55)), ${tex("grille")}` }}
    />
  );
}

export default function SoundPreview({ setFocus }: PreviewProps) {
  const [drain, setDrain] = useState<Drain | null>(null);
  const [mounted, setMounted] = useState(false);
  const mountButton = useRef<HTMLButtonElement>(null);
  const fireButton = useRef<HTMLButtonElement>(null);
  const zombies = useRef<HTMLDivElement>(null);
  const gunshot = useRef<HTMLDivElement>(null);
  const volume = useRef<HTMLSpanElement>(null);
  const needle = useRef<SVGGElement>(null);
  const [rows] = useState<Rows>(() => ({ zombies, gunshot, volume, needle }));
  // Only move focus after a click, not on first render
  const moved = useRef(false);

  useEffect(() => () => drain?.close(), [drain]);

  useEffect(() => {
    if (!moved.current) return;
    (mounted ? fireButton : mountButton).current?.focus();
  }, [mounted]);

  const mount = () => {
    const d = drain ?? createDrain();
    void d.ctx.resume();
    void d.start();
    setDrain(d);
    moved.current = true;
    setMounted(true);
    setFocus("start", true);
  };

  const unmount = () => {
    drain?.stop();
    moved.current = true;
    setMounted(false);
    setFocus("stop", true);
  };

  const fire = () => {
    void drain?.fire();
    setFocus("fire", true);
  };

  return (
    <>
      <Frame className="bg-tar">
        <Scope drain={mounted ? drain : null} rows={rows} />
        {/* Sound test menu drawn on the tube */}
        <div
          aria-hidden={!mounted}
          className={`absolute top-[7%] left-[5%] flex flex-col border border-[rgb(111_179_162/0.18)] bg-[rgb(3_6_6/0.72)] p-1 transition-opacity duration-300 max-sm:right-[5%] ${mounted ? "opacity-100" : "opacity-0"}`}
        >
          <Track row={zombies} sprite="skull" file="zombies" kind="loop" color={ZOMBIE} />
          <Track row={gunshot} sprite="bullet" file="gunshot" kind="shot" color={SHOT} />
        </div>
        {mounted && (
          <button
            type="button"
            onClick={unmount}
            aria-label="Unmount Drain"
            className="group absolute inset-0 z-20 flex cursor-pointer items-center justify-center"
          >
            <span className="bevel flex items-center gap-2 px-3 py-2 font-mono text-xs text-mist opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100">
              <PixelIcon name="pause" className="size-3 text-sodium" />
              Unmount
            </span>
          </button>
        )}
        {!mounted && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-5 bg-[radial-gradient(ellipse_55%_45%_at_center,rgb(3_5_5/0.9),transparent)] px-4 sm:gap-7">
            <span className="blink text-center font-display text-[30px] leading-none font-bold tracking-[0.1em] whitespace-nowrap text-sodium uppercase glow sm:text-5xl max-[359px]:text-2xl">Press start</span>
            {/* Menu window cut from a riveted plate: one selected item, sound note under it */}
            <div
              className="border-[16px] p-1 [image-rendering:pixelated] drop-shadow-[0_6px_0_rgb(0_0_0/0.6)]"
              style={{ borderImage: `${tex("panel")} 8 fill round` }}
            >
              <button
                ref={mountButton}
                type="button"
                onClick={mount}
                className="group relative flex w-full cursor-pointer items-center gap-2.5 py-1.5 pr-4 pl-2 whitespace-nowrap text-mist outline-offset-4 max-[359px]:pr-2.5"
              >
                <span className="absolute inset-0 border-y-2 border-[#070909] bg-[#6b4512] group-hover:bg-[#8a5a18]" />
                <span className="absolute inset-x-0 top-[2px] h-[2px] bg-sodium/60" />
                <PixelIcon name="play" className="nudge relative size-3.5 text-[#ffd08a]" />
                <span className="relative font-display text-xl leading-6 font-bold tracking-[0.04em] text-[#fff1d6] [text-shadow:2px_2px_0_#070909] max-[359px]:text-lg">
                  Mount &lt;Drain /&gt;
                </span>
              </button>
              <span className="mt-2 flex items-center justify-center gap-2 font-display text-base leading-5 font-bold text-[#9fb5ad] [text-shadow:2px_2px_0_#070909]">
                <PixelIcon name="speaker" className="size-3 text-verdigris" />
                Sound on
              </span>
            </div>
          </div>
        )}
      </Frame>
      <Strip className="flex-nowrap! items-center! justify-evenly gap-x-2!">
        <Backing />
        <Toggle on={mounted} onClick={mounted ? unmount : mount} />
        <Dial on={mounted} needle={needle} readout={volume} />
        <FireButton on={mounted} button={fireButton} onClick={fire} />
      </Strip>
    </>
  );
}
