"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Example, Fold, Token } from "./types";
import { literal } from "./ui";

const row = "grid grid-cols-[2.75rem_minmax(0,1fr)] sm:grid-cols-[3.5rem_minmax(0,1fr)]";

function Gutter({ on, children }: { on: boolean; children?: ReactNode }) {
  return (
    <span
      className={`pr-3 text-right tabular-nums transition-colors duration-[240ms] select-none sm:pr-5 ${
        on ? "text-sodium shadow-[inset_2px_0_0_#f2a33a]" : "text-dim"
      }`}
    >
      {children}
    </span>
  );
}

export function CodeView({
  example,
  values,
  lit,
  reveal,
}: {
  example: Example;
  values: Record<string, number>;
  lit: Set<number>;
  // Bumped when the lit lines should be scrolled into view
  reveal: number;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const [opened, setOpened] = useState<Set<number>>(new Set());

  const litIn = (fold: Fold) => [...lit].some((i) => i >= fold.start && i <= fold.end);
  const isOpen = (f: number) => opened.has(f) || (example.folds[f].auto && litIn(example.folds[f]));

  useEffect(() => {
    const box = scroller.current;
    if (!box || reveal === 0) return;
    const targets = [...box.querySelectorAll<HTMLElement>("[data-lit]")];
    if (targets.length === 0) return;
    // Like scrollIntoView({ block: "nearest" }), but only inside the code box
    const top = targets[0].offsetTop;
    const bottom = targets[targets.length - 1].offsetTop + targets[targets.length - 1].offsetHeight;
    const pad = 24;
    if (top < box.scrollTop + pad) box.scrollTo({ top: top - pad });
    else if (bottom > box.scrollTop + box.clientHeight - pad) {
      box.scrollTo({ top: Math.min(top - pad, bottom - box.clientHeight + pad) });
    }
  }, [reveal]);

  const slots = new Map(example.knobs.map((knob) => [`${knob.line}:${knob.token}`, knob]));

  const renderTokens = (tokens: Token[], i: number) =>
    tokens.length === 0
      ? " "
      : tokens.map((token, j) => {
          const knob = slots.get(`${i}:${j}`);
          if (knob) {
            const value = values[knob.name] ?? knob.value;
            const changed = value !== knob.value;
            return (
              <span
                key={j}
                className={`underline decoration-sodium/60 decoration-dotted underline-offset-4 ${changed ? "text-sodium" : ""}`}
                style={changed ? undefined : { color: token.color }}
              >
                {changed ? literal(knob, value) : token.text}
              </span>
            );
          }
          return (
            <span key={j} style={{ color: token.color, fontStyle: token.italic ? "italic" : undefined }}>
              {token.text}
            </span>
          );
        });

  const out: ReactNode[] = [];
  for (let i = 0; i < example.lines.length; i++) {
    const f = example.folds.findIndex((fold) => fold.start === i);
    if (f >= 0) {
      const fold = example.folds[f];
      const open = isOpen(f);
      const hot = !open && litIn(fold);
      out.push(
        <span key={`fold${f}`} className={row} {...(hot ? { "data-lit": "" } : {})}>
          <Gutter on={hot} />
          <button
            type="button"
            aria-expanded={open}
            onClick={() =>
              setOpened((all) => {
                const next = new Set(all);
                if (open) next.delete(f);
                else next.add(f);
                return next;
              })
            }
            className="w-fit pr-5 text-left text-silt transition-colors duration-[120ms] hover:text-mist"
          >
            {open ? "▾" : "▸"} {fold.label}
          </button>
        </span>,
      );
      if (!open) {
        i = fold.end;
        continue;
      }
    }

    const tokens = example.lines[i];
    const on = lit.has(i);
    const indent = (tokens[0]?.text.match(/^ */)?.[0].length ?? 0) + 2;
    out.push(
      <span
        key={i}
        {...(on ? { "data-lit": "" } : {})}
        className={`${row} transition-colors duration-[240ms] ${on ? "bg-sodium/[0.07]" : ""}`}
      >
        <Gutter on={on}>{i + 1}</Gutter>
        <span
          className="pr-5 wrap-break-word whitespace-pre-wrap"
          style={{ paddingLeft: `${indent}ch`, textIndent: `-${indent}ch` }}
        >
          {renderTokens(tokens, i)}
        </span>
      </span>,
    );
  }

  return (
    <div
      ref={scroller}
      className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain py-4 font-mono text-[12.5px] leading-5 sm:text-[13.5px] sm:leading-[22px]"
      tabIndex={0}
      role="region"
      aria-label={`Source of ${example.path}`}
    >
      <pre className="font-mono">
        <code>{out}</code>
      </pre>
    </div>
  );
}

// The source with knob values written in, for the copy button
export function sourceWith(example: Example, values: Record<string, number>) {
  return example.knobs.reduce(
    (code, knob) => code.replace(`${knob.name} = ${knob.value}`, `${knob.name} = ${literal(knob, values[knob.name] ?? knob.value)}`),
    example.code,
  );
}
