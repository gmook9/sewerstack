"use client";

import { useReducedMotion } from "motion/react";
import { useState } from "react";
import { Lantern } from "@/examples/Lantern";
import { PreviewCanvas } from "./PreviewCanvas";
import type { PreviewProps } from "./types";
import { Frame, literal, PauseButton, Slider, Strip, Usage } from "./ui";

export default function ScenePreview({ example, values, setValue, setFocus }: PreviewProps) {
  const [swing, flicker] = example.knobs;
  const still = useReducedMotion() ?? false;
  const [paused, setPaused] = useState(false);

  return (
    <>
      <Frame>
        <PreviewCanvas signal={`${values.swing} ${values.flicker}`} paused={paused}>
          <Lantern swing={values.swing} flicker={values.flicker} />
        </PreviewCanvas>
      </Frame>
      <Strip>
        <div className="flex w-full flex-col gap-y-1 sm:flex-row sm:flex-wrap sm:gap-x-8">
          {[swing, flicker].map((knob) => (
            <Slider
              key={knob.name}
              knob={knob}
              value={values[knob.name]}
              onChange={(v) => setValue(knob.name, v)}
              onFocus={() => setFocus(knob.name, true)}
            />
          ))}
        </div>
        {!still && <PauseButton paused={paused} onToggle={() => setPaused((p) => !p)} />}
        <Usage>
          &lt;Lantern swing={"{"}
          <span className="text-mist">{literal(swing, values.swing)}</span>
          {"}"} flicker={"{"}
          <span className="text-mist">{literal(flicker, values.flicker)}</span>
          {"}"} /&gt;
        </Usage>
      </Strip>
    </>
  );
}
