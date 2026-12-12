"use client";

import { motion } from "motion/react";

// HTML on top of the canvas
export function Title() {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 p-8 sm:p-12">
      <motion.h1
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.2, duration: 1.2, ease: "easeOut" }}
        className="text-3xl font-semibold tracking-tight text-fog sm:text-5xl"
      >
        project-name
      </motion.h1>
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 2, duration: 1 }}
        className="mt-2 font-mono text-sm text-dim"
      >
        Edit <span className="text-lamp">src/scenes/Intro.tsx</span> to get started.
      </motion.p>
    </div>
  );
}
