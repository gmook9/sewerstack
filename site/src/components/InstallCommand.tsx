"use client";

import { useState } from "react";
import { CLI_SOURCE } from "@/sections/links";
import { CopyButton } from "./CopyButton";
import { toPackageName, useProjectName } from "./ProjectName";
import { PixelIcon } from "./ui/PixelIcon";

export const managers = {
  npm: "npm create sewer@latest",
  pnpm: "pnpm create sewer",
  yarn: "yarn create sewer",
  bun: "bun create sewer",
} as const;

export type Manager = keyof typeof managers;

export function InstallCommand() {
  const [manager, setManager] = useState<Manager>("npm");
  const [editing, setEditing] = useState(false);
  const { name, raw, setRaw } = useProjectName();
  const command = `${managers[manager]} ${name}`;
  const shown = editing ? raw : raw ? name : "";

  return (
    <div className="w-full max-w-2xl">
      <div className="bevel relative p-2 sm:p-2.5">
        <div role="group" aria-label="Package manager" className="mb-2.5 flex flex-wrap gap-1.5 sm:mb-3">
          {(Object.keys(managers) as Manager[]).map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={manager === key}
              onClick={() => setManager(key)}
              className="btn-game min-h-8! px-3! py-0! text-[11.5px]! tracking-[0.06em]! normal-case!"
            >
              {key}
            </button>
          ))}
        </div>
        <div className="well relative flex items-center justify-between gap-3 py-2 pr-2 pl-3.5 sm:pl-4">
          <span aria-hidden className="scanlines absolute inset-0" />
          <code className="relative flex min-w-0 flex-wrap items-baseline py-1 font-mono text-[15px] leading-7 text-mist sm:text-[17px]">
            <span className="mr-[1ch] text-sodium select-none glow">$</span>
            <span className="whitespace-nowrap max-[359px]:min-w-0 max-[359px]:flex-1 max-[359px]:basis-0 max-[359px]:whitespace-normal">{managers[manager]}</span>
            <span className="max-w-full min-w-0 max-[479px]:basis-full max-[479px]:pl-[2ch] min-[480px]:ml-[1ch] min-[480px]:max-w-[calc(100%-1ch)]">
              <label htmlFor="project-name" className="sr-only">
                Project name
              </label>
              <input
                id="project-name"
                value={shown}
                placeholder="project-name"
                spellCheck={false}
                autoComplete="off"
                autoCapitalize="off"
                onFocus={() => setEditing(true)}
                onBlur={() => {
                  setEditing(false);
                  if (raw) setRaw(toPackageName(raw));
                }}
                onChange={(e) => setRaw(e.target.value)}
                style={{ width: `${Math.max(4, (shown || "project-name").length) + 0.5}ch` }}
                className="max-w-full rounded-xs border-b border-dotted border-silt bg-transparent p-0 text-mist caret-sodium outline-none placeholder:text-mist focus:border-solid focus:border-sodium focus-visible:outline-none"
              />
            </span>
          </code>
          <CopyButton text={command} lit className="btn-game btn-game-lit relative size-10! min-h-0! p-0!" />
        </div>
      </div>
      <a
        href={CLI_SOURCE}
        className="mt-3 inline-flex items-center gap-2 font-mono text-xs text-silt transition-colors duration-120 hover:text-mist"
      >
        <PixelIcon name="terminal" className="size-3" />
        CLI source
      </a>
    </div>
  );
}

// short form for the plate at the outfall, follows the name typed in the hero
export function PlateCommand() {
  const { name } = useProjectName();
  const command = `npm create sewer@latest ${name}`;
  return (
    <div className="well flex min-w-0 items-center justify-between gap-3 py-1 pr-1 pl-3">
      <code className="min-w-0 font-mono text-[12.5px] leading-5 text-mist sm:text-[13px] sm:leading-6">
        <span className="mr-2 text-sodium select-none">$</span>
        <span className="whitespace-nowrap">npm create sewer@latest</span> <span className="inline-block max-w-full break-all">{name}</span>
      </code>
      <CopyButton text={command} />
    </div>
  );
}
