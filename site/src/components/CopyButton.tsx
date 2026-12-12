"use client";

import { useEffect, useState } from "react";
import { PixelIcon } from "./ui/PixelIcon";

type CopyButtonProps = {
  text: string;
  className?: string;
  // Screen reader label, for when the text is too long to read out
  label?: string;
  // For the big lit button: dark icon on orange
  lit?: boolean;
};

// Icon only. Turns into a check once copied
export function CopyButton({ text, className = "", label, lit = false }: CopyButtonProps) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (state === "idle") return;
    const timer = setTimeout(() => setState("idle"), 1600);
    return () => clearTimeout(timer);
  }, [state]);

  const name = label ?? (text.length <= 80 ? `Copy ${text}` : "Copy");

  return (
    <button
      type="button"
      aria-label={name}
      title={state === "copied" ? "Copied" : "Copy"}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setState("copied");
        } catch {
          setState("failed");
        }
      }}
      className={`grid size-8 shrink-0 place-items-center rounded-[2px] transition-colors ${
        lit
          ? "text-[#2b1806]"
          : state === "copied"
            ? "text-verdigris"
            : state === "failed"
              ? "text-sodium"
              : "text-silt hover:bg-seam hover:text-sodium"
      } ${className}`}
    >
      <PixelIcon name={state === "copied" ? "check" : "copy"} className={lit ? "size-5" : "size-3.5"} />
      <span aria-live="polite" className="sr-only">
        {state === "copied" ? "Copied" : state === "failed" ? "Can't copy" : ""}
      </span>
    </button>
  );
}
