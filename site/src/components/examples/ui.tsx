"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Rivets } from "@/components/ui/Panel";
import { PixelIcon } from "@/components/ui/PixelIcon";
import type { Knob } from "./types";

// Knob value as it reads in the source
export function literal(knob: Knob, value: number) {
  const decimals = (String(knob.step).split(".")[1] ?? "").length;
  return String(Number(value.toFixed(decimals)));
}

// True once the examples are close to the viewport, so canvases mount late
export const Near = createContext(false);
// True while the preview frame is on screen
const OnScreen = createContext(false);
export const useOnScreen = () => useContext(OnScreen);

// Monitor bezel. 4:3 on phones, 16:10 from lg up
// `flow` lets 2D content grow on phones instead of cropping, `tall` until xl
export function Frame({
  children,
  flow = false,
  tall = false,
  className = "",
}: {
  children: ReactNode;
  flow?: boolean;
  tall?: boolean;
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [onScreen, setOnScreen] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div className="relative bg-[linear-gradient(180deg,#1a2124,#0f1315)] p-2 shadow-[inset_0_1px_0_rgb(205_211_204/0.07)] sm:p-2.5">
      <div
        ref={box}
        className={`relative w-full overflow-hidden rounded-[6px] bg-[#070909] shadow-[0_0_0_1px_#070909,0_0_0_2px_#2c3538] ${tall ? "xl:aspect-[16/10]" : "lg:aspect-[16/10]"} ${flow || tall ? "min-h-64" : "aspect-[4/3] max-lg:max-h-[80svh]"} ${className}`}
      >
        <OnScreen.Provider value={onScreen}>{children}</OnScreen.Provider>
        <div aria-hidden className="scanlines absolute inset-0 z-10 opacity-60" />
        <div aria-hidden className="pointer-events-none absolute inset-0 z-10 rounded-[6px] shadow-[inset_0_0_48px_rgb(0_0_0/0.7),inset_0_0_0_1px_rgb(205_211_204/0.05)]" />
      </div>
    </div>
  );
}

// HUD panel under the frame. Grows with its content, top aligned
export function Strip({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`relative flex flex-wrap content-start items-center gap-x-6 gap-y-3 border-t border-[#070909] bg-[linear-gradient(180deg,#151b1e,#0d1113)] px-4 py-4 shadow-[inset_0_1px_0_rgb(205_211_204/0.06)] sm:px-5 lg:min-h-32 ${className}`}
    >
      <Rivets />
      {children}
    </div>
  );
}

export const label = "font-mono text-xs tracking-[0.08em] uppercase";

// Chunky game button from the kit. Add btn-game-lit for the main action
export const button = "btn-game disabled:pointer-events-none disabled:opacity-40";

// Stops the loop so nothing moves until you ask
export function PauseButton({ paused, onToggle }: { paused: boolean; onToggle: () => void }) {
  return (
    <button type="button" onClick={onToggle} aria-pressed={paused} className={`${button} min-w-28`}>
      <PixelIcon name={paused ? "play" : "pause"} className="size-3" />
      {paused ? "Play" : "Pause"}
    </button>
  );
}

// Small round lamp, lit or not
export function Lamp({ on, tone = "sodium" }: { on: boolean; tone?: "sodium" | "verdigris" }) {
  const lit = tone === "sodium" ? "bg-sodium shadow-[0_0_8px_#f2a33a]" : "bg-verdigris shadow-[0_0_8px_#6fb3a2]";
  return (
    <span
      aria-hidden
      className={`inline-block size-2 shrink-0 rounded-full border border-[#070909] transition-colors duration-[240ms] ${on ? lit : "bg-[#2a3236]"}`}
    />
  );
}

export function Slider({
  knob,
  value,
  onChange,
  onFocus,
}: {
  knob: Knob;
  value: number;
  onChange: (value: number) => void;
  onFocus: () => void;
}) {
  const fill = ((value - knob.min) / (knob.max - knob.min)) * 100;
  return (
    <label className="group flex min-w-0 items-center gap-3 font-mono text-xs text-silt">
      <span className="min-w-16 shrink-0 transition-colors duration-[120ms] group-focus-within:text-mist group-hover:text-mist sm:w-auto">
        {knob.name}
      </span>
      <input
        type="range"
        min={knob.min}
        max={knob.max}
        step={knob.step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        onPointerDown={onFocus}
        onFocus={onFocus}
        style={{ "--fill": `${fill}%` } as React.CSSProperties}
        className="h-7 w-full min-w-0 cursor-pointer appearance-none bg-transparent sm:w-36 [&::-moz-range-thumb]:h-[18px] [&::-moz-range-thumb]:w-2.5 [&::-moz-range-thumb]:rounded-none [&::-moz-range-thumb]:border [&::-moz-range-thumb]:border-[#070909] [&::-moz-range-thumb]:bg-[linear-gradient(180deg,#e3e8e1,#8e9893)] [&::-moz-range-thumb]:shadow-[inset_-1px_-1px_0_#4a5357,0_2px_0_#070909] [&::-moz-range-track]:h-2 [&::-moz-range-track]:border [&::-moz-range-track]:border-[#070909] [&::-moz-range-track]:bg-[repeating-linear-gradient(90deg,transparent_0_6px,#080b0c_6px_8px),linear-gradient(to_right,#f2a33a_var(--fill),#1a2124_var(--fill))] [&::-webkit-slider-runnable-track]:h-2 [&::-webkit-slider-runnable-track]:border [&::-webkit-slider-runnable-track]:border-[#070909] [&::-webkit-slider-runnable-track]:bg-[repeating-linear-gradient(90deg,transparent_0_6px,#080b0c_6px_8px),linear-gradient(to_right,#f2a33a_var(--fill),#1a2124_var(--fill))] [&::-webkit-slider-thumb]:-mt-[6px] [&::-webkit-slider-thumb]:h-[18px] [&::-webkit-slider-thumb]:w-2.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:border [&::-webkit-slider-thumb]:border-[#070909] [&::-webkit-slider-thumb]:bg-[linear-gradient(180deg,#e3e8e1,#8e9893)] [&::-webkit-slider-thumb]:shadow-[inset_-1px_-1px_0_#4a5357,0_2px_0_#070909]"
      />
      <span className="well w-14 shrink-0 px-1.5 py-0.5 text-right font-display text-base leading-6 text-sodium tabular-nums glow">{literal(knob, value)}</span>
    </label>
  );
}

// The line of code the controls change, in a small sunken readout
export function Usage({ children }: { children: ReactNode }) {
  return (
    <code className="well flex min-w-0 items-start gap-2 px-2.5 py-1.5 font-mono text-xs wrap-break-word text-silt">
      <PixelIcon name="terminal" className="mt-px size-3 text-dim" />
      <span className="min-w-0">{children}</span>
    </code>
  );
}
