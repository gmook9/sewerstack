"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import type { Manager } from "@/components/InstallCommand";
import { PanelBar } from "@/components/ui/Panel";
import { PixelIcon, type IconName } from "@/components/ui/PixelIcon";
import { PmContext, PmSwitch } from "./parts";

export type Chapter = { id: string; title: string; icon: IconName; body: ReactNode };

// Game manual: chapter index on the left, one page open on the right
export function Manual({ chapters, readme }: { chapters: Chapter[]; readme: string }) {
  const [current, setCurrent] = useState(0);
  const [pm, setPm] = useState<Manager>("npm");
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const page = useRef<HTMLDivElement>(null);
  const chapter = chapters[current];

  // Keep the picked tab in view when the index scrolls sideways on phones
  const reveal = (i: number) => {
    const tab = tabs.current[i];
    const list = tab?.parentElement;
    if (!tab || !list || list.scrollWidth <= list.clientWidth) return;
    list.scrollTo({ left: tab.offsetLeft - list.clientWidth / 2 + tab.offsetWidth / 2 });
  };

  // #docs-models opens that chapter
  useEffect(() => {
    let timers: number[] = [];
    const stop = () => {
      timers.forEach(clearTimeout);
      timers = [];
    };
    const fromHash = () => {
      const id = window.location.hash.replace(/^#docs-/, "");
      const i = chapters.findIndex((c) => c.id === id);
      if (i < 0) return;
      setCurrent(i);
      reveal(i);
      // Again a bit later, sections above can still change height while they load
      stop();
      timers = [0, 400, 1200].map((ms) =>
        window.setTimeout(() => document.getElementById("docs")?.scrollIntoView({ behavior: "instant" }), ms),
      );
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    window.addEventListener("wheel", stop, { passive: true });
    window.addEventListener("touchstart", stop, { passive: true });
    return () => {
      stop();
      window.removeEventListener("hashchange", fromHash);
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchstart", stop);
    };
  }, [chapters]);

  const open = (i: number, focus = false) => {
    const next = (i + chapters.length) % chapters.length;
    setCurrent(next);
    window.history.replaceState(null, "", `#docs-${chapters[next].id}`);
    if (focus) tabs.current[next]?.focus({ preventScroll: true });
    reveal(next);
  };

  // Prev and next sit under the page, bring its top back into view
  const turn = (i: number) => {
    open(i);
    const top = page.current?.getBoundingClientRect().top;
    if (top !== undefined && top < 64) window.scrollTo({ top: window.scrollY + top - 80 });
  };

  const onKey = (e: KeyboardEvent) => {
    const keys: Record<string, number> = {
      ArrowDown: current + 1,
      ArrowRight: current + 1,
      ArrowUp: current - 1,
      ArrowLeft: current - 1,
      Home: 0,
      End: chapters.length - 1,
    };
    if (!(e.key in keys)) return;
    e.preventDefault();
    open(keys[e.key], true);
  };

  return (
    <PmContext value={pm}>
      <div className="grid gap-4 lg:grid-cols-[15.5rem_minmax(0,1fr)] lg:gap-6">
        <div className="bevel relative min-w-0 lg:sticky lg:top-20 lg:self-start">
          <PanelBar icon="book" title="Manual" right={<span className="pr-1 font-mono text-[11px] text-silt">{chapters.length} chapters</span>} />
          <div
            role="tablist"
            aria-label="Docs chapters"
            aria-orientation="vertical"
            onKeyDown={onKey}
            className="flex gap-1.5 overflow-x-auto p-2 [scrollbar-width:none] lg:flex-col lg:gap-0.5 lg:overflow-visible lg:p-1.5"
          >
            {chapters.map((c, i) => {
              const on = i === current;
              return (
                <button
                  key={c.id}
                  ref={(el) => {
                    tabs.current[i] = el;
                  }}
                  id={`docs-tab-${c.id}`}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  aria-controls={`docs-panel-${c.id}`}
                  tabIndex={on ? 0 : -1}
                  onClick={() => open(i)}
                  className={`group relative flex shrink-0 items-center gap-2.5 border px-2.5 py-2 text-left text-sm transition-colors duration-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sodium lg:border-transparent lg:py-1.5 ${
                    on
                      ? "border-sodium/40 bg-[linear-gradient(90deg,rgb(242_163_58/0.16),rgb(242_163_58/0.03))] text-sodium"
                      : "border-seam bg-tar/60 text-silt hover:bg-seam/40 hover:text-mist lg:bg-transparent"
                  }`}
                >
                  <span aria-hidden className={`hidden w-2 font-mono text-[10px] lg:inline ${on ? "text-sodium" : "text-transparent"}`}>
                    ▶
                  </span>
                  <PixelIcon name={c.icon} className={`size-3.5 shrink-0 ${on ? "text-sodium" : "text-silt group-hover:text-mist"}`} />
                  <span className={`whitespace-nowrap ${on ? "glow" : ""}`}>{c.title}</span>
                </button>
              );
            })}
          </div>
          <div className="hidden border-t border-[#070909] p-1.5 shadow-[inset_0_1px_0_#222a2e] lg:block">
            <a
              href={readme}
              className="flex items-center gap-2.5 px-2.5 py-1.5 text-sm text-silt transition-colors duration-100 hover:text-mist"
            >
              <PixelIcon name="scroll" className="size-3.5" />
              Full README
              <span aria-hidden className="ml-auto font-mono text-[11px] text-dim">
                ↗
              </span>
            </a>
          </div>
        </div>

        <div ref={page} className="bevel relative flex min-w-0 flex-col lg:min-h-[36rem]">
          <PanelBar
            icon={chapter.icon}
            title={chapter.title}
            right={<PmSwitch value={pm} onChange={setPm} />}
          />
          {chapters.map((c, i) => (
            <div
              key={c.id}
              id={`docs-panel-${c.id}`}
              role="tabpanel"
              aria-labelledby={`docs-tab-${c.id}`}
              hidden={i !== current}
              tabIndex={0}
              className="flex-1 px-4 py-5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sodium sm:px-6 sm:py-6"
            >
              <div className="max-w-[46rem] space-y-4 text-[15px] leading-6 text-mist/85">{c.body}</div>
            </div>
          ))}
          <div className="flex items-center justify-between gap-3 border-t border-[#070909] px-2 py-2 shadow-[inset_0_1px_0_#222a2e] sm:px-3">
            <button type="button" onClick={() => turn(current - 1)} className="btn-game min-h-8! px-2.5! py-0!">
              <span aria-hidden>◀</span>
              <span className="sr-only">Previous chapter: </span>
              <span className="max-sm:sr-only">{chapters[(current - 1 + chapters.length) % chapters.length].title}</span>
            </button>
            {/* page pips, the open one lit */}
            <span aria-hidden className="flex items-center gap-1">
              {chapters.map((c, i) => (
                <span key={c.id} className={`size-1.5 ${i === current ? "bg-sodium shadow-[0_0_6px_#f2a33a]" : "bg-seam"}`} />
              ))}
            </span>
            <button type="button" onClick={() => turn(current + 1)} className="btn-game min-h-8! px-2.5! py-0!">
              <span className="sr-only">Next chapter: </span>
              <span className="max-sm:sr-only">{chapters[(current + 1) % chapters.length].title}</span>
              <span aria-hidden>▶</span>
            </button>
          </div>
        </div>
      </div>
      <a
        href={readme}
        className="mt-4 inline-flex items-center gap-2 font-mono text-xs text-silt transition-colors duration-100 hover:text-mist lg:hidden"
      >
        <PixelIcon name="scroll" className="size-3" />
        Full README ↗
      </a>
    </PmContext>
  );
}
