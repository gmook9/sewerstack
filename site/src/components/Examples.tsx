"use client";

import { Fragment, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { CodeView, sourceWith } from "./examples/CodeView";
import type { Example } from "./examples/types";
import { CopyButton } from "./CopyButton";
import { previews } from "./Previews";
import { Near } from "./examples/ui";
import { PanelBar } from "./ui/Panel";
import { PixelIcon, type IconName } from "./ui/PixelIcon";

export type { Example };

// Tabs after this one are about saving data, so a rule goes before it
const SAVE_GROUP = "leaderboard";

const icons: Record<string, IconName> = {
  game: "gamepad",
  scene: "clapper",
  shots: "camera",
  subtitle: "speech",
  sound: "speaker",
  models: "cube",
  leaderboard: "trophy",
  schema: "db",
};

const defaults = (example: Example) => Object.fromEntries(example.knobs.map((knob) => [knob.name, knob.value]));

export function Examples({ examples }: { examples: Example[] }) {
  const [active, setActive] = useState(examples[0]);
  const [values, setValues] = useState(() => defaults(examples[0]));
  const [focus, setFocusState] = useState<string | null>(null);
  const [reveal, setReveal] = useState(0);
  const [near, setNear] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  // Canvases mount once the section is about 300px away, then stay
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setNear(true);
        io.disconnect();
      },
      { rootMargin: "300px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const Preview = previews[active.preview];
  const lit = new Set(focus ? (active.marks[focus] ?? []) : []);
  const folders = active.path.split("/");
  const file = folders.pop()!;

  // Keep the picked tab in view when the strip scrolls sideways on phones
  const showTab = (i: number) => {
    const tab = tabs.current[i];
    const list = tab?.parentElement;
    if (!tab || !list || list.scrollWidth <= list.clientWidth) return;
    list.scrollTo({ left: tab.offsetLeft - list.clientWidth / 2 + tab.offsetWidth / 2, behavior: "smooth" });
  };

  const open = (example: Example) => {
    showTab(examples.indexOf(example));
    setActive(example);
    setValues(defaults(example));
    setFocusState(null);
  };

  const setFocus = (mark: string | null, show = false) => {
    setFocusState(mark);
    if (show) setReveal((r) => r + 1);
  };

  // Arrow keys, Home and End move between tabs
  const onKeyDown = (e: KeyboardEvent) => {
    const at = tabs.current.findIndex((tab) => tab === e.target);
    if (at < 0) return;
    const last = examples.length - 1;
    const keys: Record<string, number> = { ArrowRight: at === last ? 0 : at + 1, ArrowLeft: at === 0 ? last : at - 1, Home: 0, End: last };
    const to = keys[e.key];
    if (to === undefined) return;
    e.preventDefault();
    open(examples[to]);
    tabs.current[to]?.focus();
  };

  return (
    <div ref={root} className="bevel relative">
      <div className="stone relative border-b border-[#070909] shadow-[inset_0_-1px_0_rgb(205_211_204/0.05)]">
        <div
          role="tablist"
          aria-label="Examples"
          onKeyDown={onKeyDown}
          className="flex snap-x snap-mandatory gap-2 overflow-x-auto px-2 pt-2.5 pb-3 [scrollbar-width:none] max-sm:mask-[linear-gradient(to_right,#000_calc(100%-24px),transparent)] sm:px-3 [&::-webkit-scrollbar]:hidden"
        >
          {examples.map((example, i) => {
            const on = example.id === active.id;
            return (
              <Fragment key={example.id}>
                {example.id === SAVE_GROUP && (
                  <span aria-hidden className="mx-1 my-1 w-1 shrink-0 bg-[linear-gradient(90deg,#070909,#2c3538,#070909)]" />
                )}
                <button
                  ref={(el) => {
                    tabs.current[i] = el;
                  }}
                  id={`tab-${example.id}`}
                  type="button"
                  role="tab"
                  tabIndex={on ? 0 : -1}
                  aria-selected={on}
                  aria-controls="example-panel"
                  onClick={() => open(example)}
                  className={`group relative flex shrink-0 snap-start items-center gap-2.5 border py-2 pr-4 pl-2 font-mono text-xs tracking-[0.08em] whitespace-nowrap uppercase transition-[color,background,transform,box-shadow] duration-[120ms] focus-visible:outline-offset-2 ${
                    on
                      ? "translate-y-0.5 border-sodium/60 bg-[linear-gradient(180deg,#2a2216,#18130c)] text-sodium shadow-[inset_0_1px_0_rgb(242_163_58/0.25),0_1px_0_#070909,0_0_16px_rgb(242_163_58/0.18)]"
                      : "border-[#070909] bg-[linear-gradient(180deg,#232b2e,#151b1d)] text-silt shadow-[inset_1px_1px_0_rgb(205_211_204/0.12),inset_-1px_-1px_0_rgb(0_0_0/0.5),0_3px_0_#070909] hover:text-mist"
                  }`}
                >
                  <span
                    aria-hidden
                    className={`grid size-6 place-items-center border transition-colors duration-[120ms] ${
                      on ? "border-sodium/50 bg-[#120e08] text-sodium" : "border-[#070909] bg-[#0b0e10] text-dim group-hover:text-silt"
                    }`}
                  >
                    <PixelIcon name={icons[example.id] ?? "file"} className={`size-3.5 ${on ? "drop-shadow-[0_0_4px_#f2a33a]" : ""}`} />
                  </span>
                  <span className={on ? "glow" : ""}>{example.label}</span>
                </button>
              </Fragment>
            );
          })}
          <span aria-hidden className="w-6 shrink-0 sm:hidden" />
        </div>
      </div>

      <div className="relative flex items-start gap-3 border-b border-[#070909] bg-[#0b0e10] px-4 py-2.5 shadow-[inset_0_1px_0_rgb(205_211_204/0.04)] sm:px-5">
        <span aria-hidden className="mt-0.5 grid size-5 shrink-0 place-items-center border border-verdigris/40 bg-verdigris/10 text-verdigris">
          <PixelIcon name="scroll" className="size-3" />
        </span>
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-2">
          <p className="min-w-0 flex-1 basis-64 text-sm leading-[22px] text-silt">
            {active.note}
            {active.tip && <Tip key={active.id} text={active.tip} />}
          </p>
          <a href={active.docs.href} className="btn-game min-h-7! shrink-0 px-2.5! py-1! text-[12px]! tracking-normal! normal-case!">
            <PixelIcon name="book" className="size-3" />
            {active.docs.label}
          </a>
        </div>
      </div>

      <div id="example-panel" role="tabpanel" aria-labelledby={`tab-${active.id}`} className="grid lg:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)]">
        <div className="min-w-0 border-b border-[#070909] lg:border-r lg:border-b-0">
          <Near.Provider value={near}>
            <Preview
              key={active.id}
              example={active}
              values={values}
              setValue={(name, v) => setValues((all) => ({ ...all, [name]: v }))}
              focus={focus}
              setFocus={setFocus}
            />
          </Near.Provider>
        </div>

        <div className="relative min-w-0 bg-slab">
          <div className="flex max-h-[55svh] flex-col lg:absolute lg:inset-0 lg:max-h-none">
            <PanelBar
              icon="file"
              className="shrink-0"
              title={<span className="normal-case tracking-normal">{file}</span>}
              sub={folders.join(" / ")}
              right={<CopyButton text={sourceWith(active, values)} label={`Copy ${file}`} />}
            />
            <CodeView key={active.id} example={active} values={values} lit={lit} reveal={reveal} />
          </div>
        </div>
      </div>
    </div>
  );
}

// Small info button. Hover or focus shows the tip, tap pins it open on phones
function Tip({ text }: { text: string }) {
  const [open, setOpen] = useState(false);

  return (
    <span className="group">
      <button
        type="button"
        aria-label="Tip"
        aria-expanded={open}
        aria-describedby="note-tip"
        onClick={() => setOpen(!open)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
        className="relative ml-1.5 inline-grid size-[18px] translate-y-[3px] place-items-center after:absolute after:-inset-3 after:content-[''] border border-verdigris/40 bg-verdigris/10 text-verdigris transition-colors hover:border-sodium/70 hover:text-sodium focus-visible:border-sodium focus-visible:text-sodium focus-visible:outline-none"
      >
        <PixelIcon name="info" className="size-3" />
      </button>
      <span
        id="note-tip"
        role="tooltip"
        className={`stone bevel absolute top-full right-4 left-4 z-30 mt-1 max-w-md border border-seam p-3 text-[13px] leading-5 text-mist shadow-[0_8px_24px_rgb(0_0_0/0.6)] sm:left-12 ${
          open ? "block" : "hidden group-hover:block group-focus-within:block"
        }`}
      >
        <span className="mb-1 flex items-center gap-1.5 font-mono text-[11px] text-sodium">
          <PixelIcon name="info" className="size-3" />
          Bigger scenes
        </span>
        {text}
      </span>
    </span>
  );
}
