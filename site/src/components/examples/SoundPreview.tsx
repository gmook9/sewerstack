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

// Needle sweeps 100 degrees across the dial
const angle = (volume: number) => -50 + volume * 100;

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

// Bat handle toggle with a lamp. Flips the component on and off
function Toggle({ on, onClick }: { on: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      aria-label={on ? "Unmount Drain" : "Mount Drain"}
      className="group flex w-14 shrink-0 cursor-pointer flex-col items-center gap-1.5 pt-1"
    >
      <span
        className={`size-2.5 rounded-full border border-[#070909] transition-[background,box-shadow] duration-[240ms] ${
          on ? "bg-verdigris shadow-[0_0_10px_#6fb3a2,inset_0_-1px_0_rgb(0_0_0/0.3)]" : "bg-[#1f2729] shadow-[inset_0_1px_0_rgb(0_0_0/0.6)]"
        }`}
      />
      <span className={`font-title text-[13px] leading-none font-black tracking-[0.14em] transition-colors duration-[240ms] ${on ? "text-verdigris glow" : "text-[#3a4447]"}`}>ON</span>
      {/* Mounting plate with a slot, the handle throws up or down */}
      <span className="relative h-14 w-9 rounded-[3px] border border-[#070909] bg-[linear-gradient(180deg,#2a3236,#171d20)] shadow-[inset_1px_1px_0_rgb(205_211_204/0.12),inset_-1px_-1px_0_rgb(0_0_0/0.5),0_2px_0_#070909]">
        <span className="absolute top-1/2 left-1/2 h-9 w-2.5 -translate-1/2 rounded-full bg-[#050707] shadow-[inset_0_2px_2px_rgb(0_0_0/0.9),0_1px_0_rgb(205_211_204/0.08)]" />
        <span
          className={`absolute left-1/2 h-7 w-3.5 -translate-x-1/2 rounded-full border border-[#070909] bg-[linear-gradient(90deg,#8e9893,#e3e8e1_40%,#a7b0ab_70%,#5a6468)] shadow-[0_3px_0_#070909] transition-[top] duration-[120ms] group-hover:bg-[linear-gradient(90deg,#c27a22,#f6b55a_40%,#e0912b_70%,#8a5418)] motion-reduce:transition-none ${
            on ? "top-0.5" : "top-[calc(100%-1.875rem)]"
          }`}
        />
      </span>
      <span className={`font-title text-[13px] leading-none font-black tracking-[0.14em] transition-colors duration-[240ms] ${on ? "text-[#3a4447]" : "text-silt"}`}>OFF</span>
    </button>
  );
}

// Perforated speaker cover, fills the spare width
function Grille() {
  return (
    <span
      aria-hidden
      className="well min-w-0 flex-1 bg-[radial-gradient(circle,#020303_1.6px,transparent_2.2px)]! bg-size-[8px_8px]! bg-center max-sm:hidden"
      style={{ backgroundColor: "#1a2023" }}
    />
  );
}

// Backlit needle dial for the loop's volume, with the exact value under it
function Dial({ on, needle, readout }: { on: boolean; needle: Rows["needle"]; readout: Rows["volume"] }) {
  const ticks = Array.from({ length: 11 }, (_, i) => i / 10);
  return (
    <div className="well relative flex min-w-0 flex-1 flex-col items-stretch justify-center p-1 sm:w-40 sm:flex-none">
      <svg viewBox="0 0 120 64" className="block w-full" aria-hidden>
        <defs>
          <radialGradient id="dial-face" cx="50%" cy="100%" r="100%">
            <stop offset="0" stopColor={on ? "#f7c779" : "#2a261e"} />
            <stop offset="0.7" stopColor={on ? "#d98d2c" : "#1d1a15"} />
            <stop offset="1" stopColor={on ? "#7a4a14" : "#141210"} />
          </radialGradient>
        </defs>
        <rect width="120" height="64" fill="url(#dial-face)" />
        <g stroke={on ? "#2a1a08" : "#3a342a"} strokeLinecap="square">
          {ticks.map((t) => {
            const a = ((angle(t) - 90) * Math.PI) / 180;
            const r1 = t % 0.5 === 0 ? 40 : 44;
            return <line key={t} x1={60 + Math.cos(a) * r1} y1={70 + Math.sin(a) * r1} x2={60 + Math.cos(a) * 50} y2={70 + Math.sin(a) * 50} strokeWidth={t % 0.5 === 0 ? 2 : 1} />;
          })}
        </g>
        <path d="M21.7 37.9A50 50 0 0 1 98.3 37.9" fill="none" stroke={on ? "#2a1a08" : "#3a342a"} strokeWidth="1" />
        <g fill={on ? "#2a1a08" : "#3a342a"} fontFamily="var(--ff-title)" fontWeight={900} textAnchor="middle">
          <text x="17" y="29" fontSize="9">0</text>
          <text x="103" y="29" fontSize="9">1</text>
          <text x="60" y="44" fontSize="10" letterSpacing="2">VOL</text>
        </g>
        <g ref={needle} style={{ transformOrigin: "60px 70px", rotate: "-50deg" }} className="transition-[rotate] duration-[160ms] ease-linear motion-reduce:transition-none">
          <line x1="60" y1="70" x2="60" y2="16" stroke={on ? "#1a0f04" : "#4a4336"} strokeWidth="1.5" />
        </g>
        <rect y="56" width="120" height="8" fill="#0a0807" />
        <rect width="120" height="64" fill="none" stroke="#070909" strokeWidth="2" />
      </svg>
      <span
        ref={readout}
        className={`pt-0.5 text-center font-display text-xl leading-6 font-bold tabular-nums transition-colors duration-[240ms] ${on ? "text-sodium glow" : "text-[#3a342a]"}`}
      >
        0.00
      </span>
    </div>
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
            <button
              ref={mountButton}
              type="button"
              onClick={mount}
              className="group relative flex cursor-pointer items-center gap-3 px-8 py-2 font-mono text-sm whitespace-nowrap text-mist outline-offset-4 max-[359px]:px-5"
            >
              <span className="absolute inset-0 border-y border-sodium/45 bg-[linear-gradient(90deg,transparent,rgb(242_163_58/0.2)_22%,rgb(242_163_58/0.2)_78%,transparent)] transition-[background] duration-[120ms] group-hover:bg-[linear-gradient(90deg,transparent,rgb(242_163_58/0.34)_22%,rgb(242_163_58/0.34)_78%,transparent)]" />
              <PixelIcon name="play" className="relative size-3 text-sodium transition-transform duration-[120ms] group-hover:translate-x-1 motion-reduce:transition-none" />
              <span className="relative group-hover:text-[#fff4e0]">Mount &lt;Drain /&gt;</span>
            </button>
            <span className="flex items-center gap-2 font-mono text-xs text-silt">
              <PixelIcon name="speaker" className="size-3" />
              Sound on
            </span>
          </div>
        )}
      </Frame>
      <Strip className="flex-nowrap! items-stretch! gap-x-3! max-[359px]:gap-x-2!">
        <Toggle on={mounted} onClick={mounted ? unmount : mount} />
        <Grille />
        <Dial on={mounted} needle={needle} readout={volume} />
        {/* Recessed collar around the trigger */}
        <span className="well flex shrink-0 p-1.5 pb-3">
          <button
            ref={fireButton}
            type="button"
            onClick={fire}
            disabled={!mounted}
            className={`flex w-20 cursor-pointer flex-col items-center justify-center gap-1.5 border border-[#070909] pb-1 transition-[transform,box-shadow,background,color] duration-[60ms] active:translate-y-1 disabled:cursor-default sm:w-24 ${
              mounted
                ? "bg-[linear-gradient(180deg,#f8c171,#e0912b_55%,#c97b1f)] text-[#1a1206] shadow-[inset_1px_1px_0_rgb(255_255_255/0.4),inset_-1px_-1px_0_rgb(0_0_0/0.25),0_5px_0_#6b4512,0_0_22px_rgb(242_163_58/0.3)] hover:bg-[linear-gradient(180deg,#fbd08e,#ea9e3c_55%,#d0842a)] active:shadow-[inset_1px_1px_0_rgb(255_255_255/0.3),0_1px_0_#6b4512]"
                : "bg-[linear-gradient(180deg,#232b2e,#171d20)] text-[#3a4447] shadow-[inset_1px_1px_0_rgb(205_211_204/0.1),inset_-1px_-1px_0_rgb(0_0_0/0.5),0_5px_0_#070909]"
            }`}
          >
            <Sprite name="bullet" className="h-8 w-4" />
            <span className="font-title text-xl leading-none font-black tracking-[0.16em]">FIRE</span>
          </button>
        </span>
      </Strip>
    </>
  );
}
