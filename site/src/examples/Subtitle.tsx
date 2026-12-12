"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";

export type Line = { speaker: string; text: string };

// Longer lines stay up longer
export function secondsFor(line: Line, wordsPerSecond: number) {
  return Math.max(1.5, line.text.split(" ").length / wordsPerSecond);
}

// Paused holds the current line until next() is called
export function useLines(lines: Line[], wordsPerSecond = 2.5, paused = false) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (paused || index >= lines.length) return;
    const ms = secondsFor(lines[index], wordsPerSecond) * 1000;
    const timer = setTimeout(() => setIndex(index + 1), ms);
    return () => clearTimeout(timer);
  }, [index, lines, wordsPerSecond, paused]);

  const next = () => setIndex((i) => i + 1);
  return { line: lines[index] ?? null, next };
}

// Seconds per letter while a line types in
const TYPE = 0.025;

export function Subtitle({ line }: { line: Line | null }) {
  const still = useReducedMotion();
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-[11%] flex justify-center px-3 sm:px-6">
      <AnimatePresence mode="wait">
        {line && (
          <motion.p
            key={line.text}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="dialogue"
          >
            <span className="dialogue-name">
              {line.speaker}
            </span>
            <span className="sr-only">{line.text}</span>
            <span aria-hidden>
              {[...line.text].map((letter, i) => (
                <motion.span key={i} initial={{ opacity: still ? 1 : 0 }} animate={{ opacity: 1 }} transition={{ delay: i * TYPE, duration: 0 }}>
                  {letter}
                </motion.span>
              ))}
            </span>
            <motion.span
              aria-hidden
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: still ? 0 : line.text.length * TYPE }}
              className="absolute right-2.5 bottom-1 text-xs text-sodium"
            >
              <span className="blink">▼</span>
            </motion.span>
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
