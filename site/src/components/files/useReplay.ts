"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

const query = "(prefers-reduced-motion: reduce)";
const subscribe = (cb: () => void) => {
  const mq = window.matchMedia(query);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
const noop = () => () => {};

// ~20 renders a second is plenty for typing and spinners
const STEP = 50;

// Shows the final state until the element is 15% visible, then plays once
// frames are the times (ms) where something happens, the last one is the end
export function useReplay<T extends HTMLElement>(frames: number[]) {
  const end = Math.max(0, ...frames);
  const ref = useRef<T>(null);
  const elapsed = useRef(0);
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [run, setRun] = useState(0);
  const reduced = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
  const hydrated = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );

  // first time it scrolls in
  useEffect(() => {
    const el = ref.current;
    if (!el || reduced || started) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        elapsed.current = 0;
        setT(0);
        setStarted(true);
        setPlaying(true);
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduced, started]);

  // play, paused while off screen
  useEffect(() => {
    const el = ref.current;
    if (!el || !playing || reduced) return;
    let raf = 0;
    let last = 0;
    let visible = false;
    let step = -1;

    const tick = (now: number) => {
      const dt = last ? Math.min(now - last, 100) : 0;
      last = now;
      elapsed.current = Math.min(elapsed.current + dt, end);
      if (elapsed.current >= end) {
        raf = 0;
        setPlaying(false);
        return;
      }
      const s = Math.floor(elapsed.current / STEP);
      if (s !== step) {
        step = s;
        setT(s * STEP);
      }
      raf = visible ? requestAnimationFrame(tick) : 0;
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !raf) {
        last = 0;
        raf = requestAnimationFrame(tick);
      }
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [end, playing, reduced, run]);

  const on = playing && !reduced;
  return {
    ref,
    t: on ? t : end,
    playing: on,
    canReplay: hydrated && !reduced,
    replay: () => {
      elapsed.current = 0;
      setT(0);
      setStarted(true);
      setPlaying(true);
      setRun((r) => r + 1);
    },
    skip: () => {
      elapsed.current = end;
      setPlaying(false);
    },
  };
}
