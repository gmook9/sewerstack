"use client";

import type { PreviewProps } from "./types";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { PanelBar } from "@/components/ui/Panel";
import { Frame, Strip } from "./ui";

const columns: [string, string, string][] = [
  ["id", "bigint", "identity"],
  ["user_id", "uuid", "auth.uid()"],
  ["value", "integer", ">= 0"],
  ["created_at", "timestamptz", "now()"],
];

const who = [
  { name: "Visitors", role: "anon", insert: null },
  { name: "Players", role: "authenticated", insert: "own scores only" },
];

const rust = "text-[#c0603f]";

// Lit check or dead cross in a sunken socket
function Mark({ on }: { on: boolean }) {
  return (
    <span
      className={`well grid size-9 shrink-0 place-items-center ${on ? "text-verdigris drop-shadow-[0_0_6px_rgb(111_179_162/0.6)]" : rust}`}
    >
      <PixelIcon name={on ? "check" : "cross"} className="size-5" />
    </span>
  );
}

export default function SchemaPreview({ focus, setFocus }: PreviewProps) {
  const lit = (mark: string) => `transition-colors duration-[240ms] ${focus === mark ? "bg-sodium/[0.08]" : ""}`;

  return (
    <>
      <Frame tall className="bg-tar">
        <div className="grid h-full content-center items-start gap-5 p-4 max-[359px]:p-3 sm:grid-cols-2 sm:p-6 lg:grid-cols-1 xl:grid-cols-2">
          <div
            role="group"
            aria-label="public.scores columns"
            tabIndex={0}
            onFocus={() => setFocus("table", true)}
            onPointerEnter={() => setFocus("table", true)}
            className="bevel min-w-0"
          >
            <PanelBar icon="db" title={<span className="normal-case">public.scores</span>} right={
                <span title="Row Level Security on" className="flex items-center gap-1.5 pr-1 font-mono text-[11.5px] text-verdigris">
                  <PixelIcon name="key" className="size-3" />
                  RLS on
                </span>
              }
            />
            <ul className="p-2 font-mono text-xs max-[359px]:p-1">
              {columns.map(([name, type, note], i) => (
                <li
                  key={name}
                  className={`flex items-center gap-2 px-2 py-2 max-[359px]:flex-wrap max-[359px]:gap-y-0.5 ${i % 2 ? "" : "bg-mist/[0.03]"} ${name === "user_id" ? lit("owner") : ""}`}
                  onPointerEnter={name === "user_id" ? () => setFocus("owner", true) : undefined}
                  onPointerLeave={name === "user_id" ? () => setFocus("table", true) : undefined}
                >
                  <span className="min-w-0 flex-1 truncate text-mist max-[359px]:basis-full">{name}</span>
                  <span className="w-20 text-silt">{type}</span>
                  <span className="ml-auto w-16 text-right text-sodium/80">{note}</span>
                </li>
              ))}
            </ul>
          </div>

          <div role="group" aria-label="Who can read and insert" className="bevel min-w-0">
            <PanelBar icon="lock" title={<span className="normal-case">Access</span>} />
            <div className="grid grid-cols-[minmax(0,1fr)_4.5rem_4.5rem] p-2 text-sm max-[359px]:grid-cols-[minmax(0,1fr)_3.75rem_3.75rem]">
              <span />
              {["read", "insert"].map((mark) => (
                <button
                  key={mark}
                  type="button"
                  onClick={() => setFocus(mark, true)}
                  onFocus={() => setFocus(mark, true)}
                  onPointerEnter={() => setFocus(mark, true)}
                  className={`py-1.5 font-mono text-xs text-silt hover:text-mist ${lit(mark)}`}
                >
                  {mark}
                </button>
              ))}
              {who.map((row) => (
                <div key={row.role} className="contents">
                  <span className="flex min-w-0 flex-col border-t border-seam/60 px-2 py-2.5 max-[359px]:px-1.5">
                    <span className="text-mist">{row.name}</span>
                    <span className="font-mono text-xs text-silt max-[359px]:text-[11px]">{row.role}</span>
                  </span>
                  <span
                    className={`flex justify-center border-t border-seam/60 py-2.5 ${lit("read")}`}
                    onPointerEnter={() => setFocus("read", true)}
                  >
                    <Mark on />
                  </span>
                  <span
                    className={`flex flex-col items-center gap-1 border-t border-seam/60 py-2.5 ${lit("insert")}`}
                    onPointerEnter={() => setFocus("insert", true)}
                  >
                    <Mark on={!!row.insert} />
                    {row.insert && <span className="text-center font-mono text-[10px] leading-tight text-silt">{row.insert}</span>}
                  </span>
                </div>
              ))}
            </div>
            <p className="border-t border-seam/60 px-4 py-2 font-mono text-[11px] text-dim">Neither role can read user_id</p>
          </div>
        </div>
      </Frame>
      <Strip>
        <div
          role="note"
          tabIndex={0}
          aria-label="Only the service role can update or delete. Everything else is revoked."
          className="flex flex-wrap items-center gap-x-6 gap-y-3"
          onFocus={() => setFocus("locked", true)}
          onPointerEnter={() => setFocus("locked", true)}
        >
          <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="bevel grid size-8 place-items-center text-sodium">
              <PixelIcon name="key" className="size-4" />
            </span>
            <span className="font-mono text-xs text-mist">service_role</span>
            <span className="flex items-center gap-1 font-mono text-xs text-sodium">
              <PixelIcon name="check" className="size-3" /> update
            </span>
            <span className="flex items-center gap-1 font-mono text-xs text-sodium">
              <PixelIcon name="check" className="size-3" /> delete
            </span>
          </span>
          <span className="flex items-center gap-2 font-mono text-xs text-silt">
            <PixelIcon name="cross" className={`size-3 ${rust}`} />
            everything else revoked
          </span>
        </div>
      </Strip>
    </>
  );
}
