"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { Token } from "@/components/examples/types";
import { CopyButton } from "@/components/CopyButton";
import { managers, type Manager } from "@/components/InstallCommand";
import { useProjectName } from "@/components/ProjectName";
import { Words } from "@/components/ui/Words";

// bun build is the bundler, so scripts always go through bun run
const runs: Record<Manager, string> = { npm: "npm run", pnpm: "pnpm", yarn: "yarn", bun: "bun run" };

export const PmContext = createContext<Manager>("npm");

// {create} {run} {pm} {name} and {--} follow the picked package manager and project name
function useFill() {
  const pm = useContext(PmContext);
  const { name } = useProjectName();
  return (text: string) =>
    text
      .replaceAll("{create}", managers[pm])
      .replaceAll("{run}", runs[pm])
      .replaceAll("{pm}", pm)
      .replaceAll("{name}", name)
      .replaceAll("{--}", pm === "npm" ? "-- " : "");
}

export function Fill({ text }: { text: string }) {
  return <>{useFill()(text)}</>;
}

// Command box, one or more lines, copy all
export function Cmd({ lines, note }: { lines: string[]; note?: string }) {
  const fill = useFill();
  const filled = lines.map(fill);
  return (
    <div className="well flex items-start justify-between gap-2 py-1.5 pr-1 pl-3 sm:pl-3.5">
      <pre className="min-w-0 overflow-x-auto py-1 font-mono text-[12.5px] leading-[22px] text-mist sm:text-[13.5px]">
        {filled.map((line, i) => (
          <span key={i} className="block -indent-[2ch] pl-[2ch] wrap-break-word whitespace-pre-wrap sm:whitespace-pre">
            <span className="mr-2 text-sodium select-none">$</span>
            <Words text={line} />
          </span>
        ))}
      </pre>
      <div className="flex shrink-0 items-center gap-2">
        {note && <span className="hidden font-mono text-[11px] text-dim sm:inline">{note}</span>}
        <CopyButton text={filled.join("\n")} />
      </div>
    </div>
  );
}

// Highlighted source with a file label
export function Code({ path, code, lines }: { path: string; code: string; lines: Token[][] }) {
  return (
    <div className="well">
      <div className="flex items-center justify-between border-b border-[#1a2124] pl-3 sm:pl-3.5">
        <span className="truncate font-mono text-[11px] tracking-[0.04em] text-silt">{path}</span>
        <CopyButton text={code} label={`Copy ${path}`} />
      </div>
      <pre className="overflow-x-auto px-3 py-2.5 font-mono text-[12.5px] leading-[21px] sm:px-3.5 sm:text-[13px]">
        {lines.map((tokens, i) => (
          <span key={i} className="block">
            {tokens.length === 0
              ? " "
              : tokens.map((t, j) => (
                  <span key={j} style={{ color: t.color, fontStyle: t.italic ? "italic" : undefined }}>
                    {t.text}
                  </span>
                ))}
          </span>
        ))}
      </pre>
    </div>
  );
}

export function PmSwitch({ value, onChange }: { value: Manager; onChange: (pm: Manager) => void }) {
  return (
    <div role="group" aria-label="Package manager for commands" className="flex gap-1">
      {(Object.keys(managers) as Manager[]).map((key) => (
        <button
          key={key}
          type="button"
          aria-pressed={value === key}
          onClick={() => onChange(key)}
          className="btn-game min-h-8! px-1.5! py-0! text-[10.5px]! sm:min-h-6! tracking-[0.04em]! normal-case!"
        >
          {key}
        </button>
      ))}
    </div>
  );
}

export function Inline({ children }: { children: ReactNode }) {
  return <code className="bg-[#080b0c] px-1 py-px font-mono text-[0.88em] wrap-break-word text-mist ring-1 ring-[#1a2124]">{children}</code>;
}
