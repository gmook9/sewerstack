"use client";

import { MotionConfig, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Lantern } from "@/examples/Lantern";
import { secondsFor, Subtitle, useLines, type Line } from "@/examples/Subtitle";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { PreviewCanvas } from "./PreviewCanvas";
import type { PreviewProps } from "./types";
import { button, Frame, literal, PauseButton, Slider, Strip, Usage } from "./ui";

const script: Line[] = [
  { speaker: "Starlene", text: "Lamp works. Left or right?" },
  { speaker: "Darla Gratch", text: "Right smells worse. I think that's good." },
  { speaker: "Starlene", text: "That's not how smells work." },
  { speaker: "Plumber", text: "Don't touch the red valve." },
  { speaker: "Darla Gratch", text: "Noted. Touching the red valve." },
  { speaker: "Starlene", text: "Darla." },
];

// Pixel portraits on a 12x12 grid. Each letter is a colour, "." is empty
type Face = { rows: string[]; talk: string[]; colors: Record<string, string>; tint: string };

const faces: Record<string, Face> = {
  Starlene: {
    rows: [
      "....P..P.P..",
      "...PP.PPPP..",
      "...pPPPPPp..",
      ".GGGpPPPpGG.",
      ".GGGGGGGGGG.",
      ".GwkGGGGwkG.",
      ".GGGGggGGGG.",
      "..GGGGGGGG..",
      "..GGmmmmGG..",
      "..gGGGGGGg..",
      "...gGGGGg...",
      "....gGGg....",
    ],
    talk: ["", "", "", "", "", "", "", "", "....oooo....", "....orro...."],
    colors: { P: "#a865d8", p: "#64328a", G: "#7cb65c", g: "#47743a", w: "#e7f0d8", k: "#0b0e0f", m: "#2a3f22", o: "#070909", r: "#9c3a3a" },
    tint: "#a865d8",
  },
  "Darla Gratch": {
    rows: [
      "...HHHHHH...",
      "..HhhHHHHH..",
      ".HhHHHHHHHH.",
      ".HHHHHHHHHH.",
      ".HHSSSSSSHH.",
      ".HHCCSSCCHH.",
      ".HHSSSSSSHH.",
      ".HHSSSsSSHH.",
      ".HHSSmmSSHH.",
      ".HHHSSSSHHH.",
      "HHHHsSSsHHHH",
      ".....ss.....",
    ],
    talk: ["", "", "", "", "", "", "", "", ".....oo.....", ".....oo....."],
    colors: { H: "#1d1b25", h: "#454060", S: "#c2b4a4", s: "#8a7c70", C: "#6ff4ea", m: "#5a3438", o: "#070909" },
    tint: "#6fb3a2",
  },
  Plumber: {
    rows: [
      "...bBBBBb...",
      "..BBBWWBBB..",
      ".BBBBBWWBBB.",
      "bBBBBBBBBBBb",
      "bBkkkBBkkkBb",
      "bBBeBBBBeBBb",
      "bBBBBbbBBBBb",
      "KBBBBBBBBBBK",
      "KKKKKmmKKKKK",
      "KKKKKKKKKKKK",
      ".KKKKKKKKKK.",
      "..KKKKKKKK..",
    ],
    talk: ["", "", "", "", "", "", "", "", "....oooo....", ".....oo....."],
    colors: { B: "#4f7fc4", b: "#2f5088", W: "#8ab2ea", k: "#14203a", e: "#e8e2c8", K: "#111315", m: "#7a2a2a", o: "#070909" },
    tint: "#5f8fd0",
  },
};

const short: Record<string, string> = { "Darla Gratch": "Darla" };

// One rect per run of same coloured pixels
function Pixels({ rows, colors }: { rows: string[]; colors: Record<string, string> }) {
  return rows.flatMap((row, y) => {
    const runs: ReactNode[] = [];
    for (let x = 0; x < row.length; ) {
      const c = row[x];
      let end = x + 1;
      while (row[end] === c) end++;
      if (colors[c]) runs.push(<rect key={`${x}-${y}`} x={x} y={y} width={end - x} height={1} fill={colors[c]} />);
      x = end;
    }
    return runs;
  });
}

// Tiny speaker portrait. The mouth flaps while the line plays
function Portrait({ speaker, state, talking }: { speaker: string; state: "past" | "on" | "next"; talking: boolean }) {
  const face = faces[speaker];
  return (
    <span
      aria-hidden
      className="relative block size-6 shrink-0 shadow-[inset_0_0_0_1px_#070909,0_0_0_1px_#2c3538] sm:size-9"
      style={{ background: `radial-gradient(circle at 50% 35%, ${face.tint}${state === "on" ? "55" : "26"}, #070909 75%)` }}
    >
      <svg
        viewBox="0 0 12 12"
        shapeRendering="crispEdges"
        className={`block size-full transition-[filter] duration-[240ms] ${state === "on" ? "" : state === "past" ? "brightness-[.45] grayscale" : "brightness-[.7] grayscale-[.6]"}`}
      >
        <Pixels rows={face.rows} colors={face.colors} />
        {talking && (
          <g className="animate-[blink_.36s_steps(1)_infinite]">
            <Pixels rows={face.talk} colors={face.colors} />
          </g>
        )}
      </svg>
    </span>
  );
}

// Block meter. Blocks switch on one by one over the line's time
function Meter({ seconds, state, paused, still }: { seconds: number; state: "past" | "on" | "next"; paused: boolean; still: boolean }) {
  const blocks = Math.max(3, Math.round(seconds * 3));
  return (
    <span aria-hidden className="flex h-2 gap-px border border-[#070909] bg-[#070909] p-px">
      {Array.from({ length: blocks }, (_, i) => (
        <span key={i} className={`relative flex-1 ${state === "past" ? "bg-[#4a5357]" : "bg-[#182023]"}`}>
          {state === "on" && (
            <span
              className="absolute inset-0 bg-sodium shadow-[0_0_5px_rgb(242_163_58/0.7)]"
              style={
                still
                  ? undefined
                  : {
                      animationName: "light-on",
                      animationDuration: "1ms",
                      animationTimingFunction: "steps(1)",
                      animationFillMode: "both",
                      animationDelay: `${(i / blocks) * seconds}s`,
                      animationPlayState: paused ? "paused" : "running",
                    }
              }
            />
          )}
        </span>
      ))}
    </span>
  );
}

// Runs the script. Remount it to start over
function Script({
  wordsPerSecond,
  paused,
  still,
  onPause,
  onLine,
  onEnd,
  children,
}: {
  wordsPerSecond: number;
  paused: boolean;
  still: boolean;
  onPause: () => void;
  onLine: (line: Line | null) => void;
  onEnd: () => void;
  children: ReactNode;
}) {
  // Reduced motion holds each line until Next
  const { line, next } = useLines(script, wordsPerSecond, paused || still);
  const index = line ? script.indexOf(line) : script.length;

  // The line's timer starts over on resume, so the meter does too
  const [run, setRun] = useState(0);
  const [wasPaused, setWasPaused] = useState(paused);
  if (wasPaused !== paused) {
    setWasPaused(paused);
    if (!paused) setRun((r) => r + 1);
  }

  useEffect(() => onLine(line), [line, onLine]);

  useEffect(() => {
    if (line || paused) return;
    const timer = setTimeout(onEnd, 1400);
    return () => clearTimeout(timer);
  }, [line, paused, onEnd]);

  return (
    <>
      <ol
        className="well relative flex w-full gap-[3px] px-1.5 py-3.5 sm:gap-1 before:absolute before:inset-x-1 before:top-1 before:h-1.5 before:bg-[repeating-linear-gradient(90deg,#1c2427_0_5px,transparent_5px_10px)] after:absolute after:inset-x-1 after:bottom-1 after:h-1.5 after:bg-[repeating-linear-gradient(90deg,#1c2427_0_5px,transparent_5px_10px)]"
        aria-label="Script"
      >
        {script.map((cue, i) => {
          const state = i === index ? "on" : i < index ? "past" : "next";
          const on = state === "on";
          const seconds = secondsFor(cue, wordsPerSecond);
          return (
            <li
              key={i}
              aria-current={on ? "step" : undefined}
              style={{ flexGrow: seconds }}
              className={`@container relative flex min-w-[30px] basis-0 flex-col items-center gap-1.5 border-2 p-px transition-[border-color,background-color] duration-[240ms] sm:min-w-[54px] sm:items-stretch sm:p-1.5 ${
                on
                  ? "border-sodium/70 bg-[linear-gradient(180deg,#241c10,#130f0a)] shadow-[inset_0_0_14px_rgb(242_163_58/0.18),0_0_0_1px_#070909]"
                  : "border-[#252d30] bg-[linear-gradient(180deg,#161c1f,#0d1113)] shadow-[inset_1px_1px_0_rgb(205_211_204/0.06),0_0_0_1px_#070909]"
              }`}
            >
              <span aria-hidden className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(180deg,rgb(205_211_204/0.025)_0_1px,transparent_1px_3px)]" />
              <span className="flex items-start justify-between gap-1">
                <Portrait speaker={cue.speaker} state={state} talking={on && !paused && !still} />
                <span
                  aria-hidden
                  className={`hidden pr-0.5 font-display text-2xl leading-none font-bold sm:@[3.75rem]:block ${on ? "text-sodium glow" : "text-dim"}`}
                >
                  {i + 1}
                </span>
              </span>
              <span className="sr-only">{cue.speaker}</span>
              <span aria-hidden className={`hidden truncate font-mono text-[11px] leading-none sm:@[3.25rem]:block ${on ? "text-mist" : "text-dim"}`}>
                {short[cue.speaker] ?? cue.speaker}
              </span>
              <span
                className={`font-mono text-[10px] leading-none tabular-nums sm:font-display sm:text-base sm:font-bold ${on ? "text-sodium glow" : state === "past" ? "text-dim" : "text-silt"}`}
              >
                {seconds.toFixed(1)}s
              </span>
              <span className="mt-auto self-stretch">
                <Meter key={`${run}-${seconds}`} seconds={seconds} state={state} paused={paused} still={still} />
              </span>
            </li>
          );
        })}
      </ol>
      <div className="flex w-full flex-wrap items-center gap-x-6 gap-y-3">
        {still ? (
          <button type="button" onClick={index >= script.length - 1 ? onEnd : next} className={button}>
            <PixelIcon name="next" className="size-3" />
            Next line
          </button>
        ) : (
          <PauseButton paused={paused} onToggle={onPause} />
        )}
        {children}
      </div>
    </>
  );
}

export default function SubtitlePreview({ example, values, setValue, setFocus }: PreviewProps) {
  const still = useReducedMotion() ?? false;
  const [round, setRound] = useState(0);
  const [paused, setPaused] = useState(false);
  const [line, setLine] = useState<Line | null>(null);
  const restart = useCallback(() => setRound((r) => r + 1), []);
  const [knob] = example.knobs;
  const wordsPerSecond = values.wordsPerSecond;

  return (
    <MotionConfig reducedMotion="user">
      <Frame>
        <PreviewCanvas camera={[1.7, 0.75, 7.8]} look={[-0.4, 1.7, -3]} paused={paused}>
          <Lantern />
        </PreviewCanvas>
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[8%] bg-[#060707]" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[8%] bg-[#060707]" />
        <Subtitle line={line} />
      </Frame>
      <Strip>
        <Script
          key={round}
          wordsPerSecond={wordsPerSecond}
          paused={paused}
          still={still}
          onPause={() => setPaused((p) => !p)}
          onLine={setLine}
          onEnd={restart}
        >
          <Slider
            knob={knob}
            value={wordsPerSecond}
            onChange={(v) => setValue(knob.name, v)}
            onFocus={() => setFocus(knob.name, true)}
          />
          <Usage>
            const {"{"} line {"}"} = <span className="text-mist">useLines</span>(script,{" "}
            <span className="text-mist">{literal(knob, wordsPerSecond)}</span>)
          </Usage>
        </Script>
      </Strip>
    </MotionConfig>
  );
}
