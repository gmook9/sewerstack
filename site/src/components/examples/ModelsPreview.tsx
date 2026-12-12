"use client";

import { useReducedMotion } from "motion/react";
import { useState } from "react";
import { DoorModel } from "./DoorModel";
import { PreviewCanvas } from "./PreviewCanvas";
import type { PreviewProps } from "./types";
import { ModelTools } from "@/components/ModelTools";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { button, Frame, Strip, Usage } from "./ui";

// Sizes for a door like this with 1K textures, before and after npm run models
const steps = [
  { path: "models/door.glb", size: "2.31", unit: "MB", what: "PNG textures, raw mesh", mark: "raw", raw: true },
  { path: "public/models/door.glb", size: "214", unit: "KB", what: "WebP textures, meshopt", mark: "load", raw: false },
];

// Ring, eye and three prongs, close enough at 16px
export default function ModelsPreview({ setFocus }: PreviewProps) {
  const still = useReducedMotion() ?? false;
  const [raw, setRaw] = useState(false);

  const pick = (step: (typeof steps)[number]) => {
    setRaw(step.raw);
    setFocus(step.mark, true);
  };

  return (
    <>
      <Frame>
        <div className="absolute inset-0" onPointerEnter={() => setFocus("place", true)}>
          <PreviewCanvas set={false} camera={[0, 1.4, 5.2]} look={[0, 0.85, 0]} signal={raw}>
            <DoorModel raw={raw} still={still} />
          </PreviewCanvas>
        </div>
        <div className="pointer-events-none absolute top-3 left-3 z-20 flex items-stretch border border-[#070909] bg-tar/85 shadow-[inset_0_1px_0_rgb(205_211_204/0.08)] sm:top-4 sm:left-4">
          {steps.map((step, i) => (
            <div key={step.path} className="flex items-center">
              {i > 0 && <PixelIcon name="arrow" className="mx-1 size-3 text-dim" />}
              <div className={`px-3 py-1 ${step.raw === raw ? "bg-sodium/[0.08]" : ""}`}>
                <span
                  className={`font-display text-2xl leading-8 tabular-nums sm:text-[30px] sm:leading-10 ${step.raw === raw ? "text-sodium glow" : "text-silt"}`}
                >
                  {step.size}
                  <span className="ml-1 text-lg sm:text-xl">{step.unit}</span>
                </span>
              </div>
            </div>
          ))}
        </div>
        <span className="pointer-events-none absolute bottom-3 left-3 z-20 flex items-center gap-1.5 border border-[#070909] bg-tar/85 px-2 py-1 font-mono text-xs text-silt sm:bottom-4 sm:left-4">
          <PixelIcon name="cube" className="size-3 text-sodium" />
          {"<Door />"}
        </span>
        <ModelTools className="absolute right-3 bottom-3 z-20 flex flex-col items-end gap-1.5 sm:right-4 sm:bottom-4 sm:flex-row sm:items-center sm:gap-2" />
      </Frame>
      <Strip>
        <div className="flex w-full flex-wrap gap-3" role="group" aria-label="Model file">
          {steps.map((step) => (
            <button
              key={step.path}
              type="button"
              aria-pressed={step.raw === raw}
              onClick={() => pick(step)}
              onFocus={() => setFocus(step.mark, true)}
              onPointerEnter={() => setFocus(step.mark, true)}
              className={`${button} justify-start gap-3 py-2! text-left normal-case! tracking-normal!`}
            >
              <PixelIcon name={step.raw ? "cube" : "packed"} className="size-4" />
              <span className="flex flex-col">
                <span>{step.path}</span>
                <span className="text-[11px] text-silt">{step.what}</span>
              </span>
            </button>
          ))}
        </div>
        <Usage>
          npm run models runs <span className="text-mist">gltf-transform optimize --compress meshopt --texture-compress webp</span> on each
          file in models/
        </Usage>
      </Strip>
    </>
  );
}
