"use client";

import { useEffect, useRef, useState } from "react";
import { CopyButton } from "@/components/CopyButton";
import { PanelBar } from "@/components/ui/Panel";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { useProjectName } from "@/components/ProjectName";
import { GitHubIcon } from "./Icons";
import { GITHUB, SECTIONS } from "./links";

export function Nav() {
  const { name } = useProjectName();
  const [scrolled, setScrolled] = useState(false);
  const [current, setCurrent] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const command = `npm create sewer@latest ${name}`;

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > window.innerHeight * 0.6);
      // Last section whose top is in the upper part of the screen wins
      let here: string | null = null;
      for (const [, id] of SECTIONS) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= window.innerHeight * 0.4) here = id;
      }
      setCurrent(here);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const behind = [document.querySelector("main"), document.querySelector("body > footer, footer")];
    for (const el of behind) el?.setAttribute("inert", "");
    document.body.style.overflow = "hidden";
    sheet.current?.querySelector("a")?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      for (const el of behind) el?.removeAttribute("inert");
    };
  }, [open]);

  return (
    <>
      <a
        href="#examples"
        className="sr-only bg-sodium px-3 py-2 text-sm text-tar focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50"
      >
        Skip to examples
      </a>

      <header
        className={`fixed inset-x-0 top-0 z-40 transition-colors duration-200 ${
          scrolled || open
            ? "border-b border-[#070909] bg-[linear-gradient(180deg,#13181a,#0c0f11)] shadow-[inset_0_-1px_0_#222a2e,0_3px_0_rgb(7_9_9/0.6)]"
            : "border-b border-transparent"
        }`}
      >
        <nav aria-label="Main" className="mx-auto flex h-14 max-w-[1280px] items-center justify-between gap-3 px-5 max-[359px]:px-4 sm:gap-6 sm:px-10">
          <a
            href="#top"
            className="shrink-0 font-display text-[22px] font-black tracking-tight whitespace-nowrap uppercase select-none max-[359px]:text-[19px]"
          >
            Sewer Stack
          </a>

          <ul className="hidden items-center gap-7 text-sm lg:flex">
            {SECTIONS.map(([label, id, icon]) => {
              const here = current === id;
              return (
                <li key={id}>
                  <a
                    href={`#${id}`}
                    aria-current={here ? "location" : undefined}
                    className={`group flex items-center gap-2 transition-colors duration-100 ${here ? "text-mist" : "text-mist/70 hover:text-mist"}`}
                  >
                    <PixelIcon
                      name={icon}
                      className={`size-3 transition-colors duration-100 ${here ? "text-sodium" : "text-dim group-hover:text-silt"}`}
                    />
                    <span className={here ? "glow" : ""}>{label}</span>
                  </a>
                </li>
              );
            })}
          </ul>

          <div className="flex min-w-0 items-center gap-2.5 sm:gap-4">
            <div
              className={`well hidden min-w-0 items-center py-0.5 pr-0.5 pl-3 transition-opacity duration-200 md:flex ${
                scrolled ? "opacity-100" : "pointer-events-none opacity-0"
              }`}
              inert={!scrolled}
            >
              <code className="min-w-0 truncate font-mono text-[13px] whitespace-nowrap text-mist">
                <span className="mr-2 text-sodium select-none">$</span>
                {command}
              </code>
              <CopyButton text={command} />
            </div>
            {scrolled && <CopyButton text={command} label="Copy install command" className="well shrink-0 md:hidden" />}
            <a href={GITHUB} aria-label="GitHub repository" className="shrink-0 text-mist transition-colors hover:text-sodium">
              <GitHubIcon className="size-5" />
            </a>
            <button
              ref={toggle}
              type="button"
              aria-expanded={open}
              aria-controls="menu"
              onClick={() => setOpen((v) => !v)}
              className="btn-game min-h-8! shrink-0 px-2.5! py-0! lg:hidden!"
            >
              <PixelIcon name={open ? "pause" : "play"} className="size-3" />
              {open ? "Close" : "Menu"}
            </button>
          </div>
        </nav>

        {open && (
          <div ref={sheet} id="menu" className="stone h-[calc(100dvh-3.5rem)] overflow-y-auto px-5 pt-8 pb-10 sm:px-10 lg:hidden">
            <nav aria-label="Menu" className="bevel relative mx-auto max-w-sm">
              <PanelBar icon="pause" title="Paused" right={<kbd className="hidden border border-seam bg-tar px-1.5 py-0.5 font-mono text-[11px] text-silt sm:inline">Esc</kbd>} />
              <ul className="p-2">
                {SECTIONS.map(([label, id, icon]) => {
                  const here = id === current;
                  return (
                    <li key={id}>
                      <a
                        href={`#${id}`}
                        aria-current={here ? "location" : undefined}
                        onClick={() => setOpen(false)}
                        className={`flex items-center gap-3.5 px-3 py-3 font-display text-[28px] leading-none font-black uppercase [font-variation-settings:'ROND'_100] ${
                          here ? "bg-[linear-gradient(90deg,rgb(242_163_58/0.16),transparent)] text-sodium" : "text-mist"
                        }`}
                      >
                        <span aria-hidden className={`w-3 font-mono text-xs ${here ? "text-sodium" : "text-transparent"}`}>
                          ▶
                        </span>
                        <PixelIcon name={icon} className={`size-5 ${here ? "text-sodium" : "text-silt"}`} />
                        <span className={here ? "glow" : ""}>{label}</span>
                      </a>
                    </li>
                  );
                })}
              </ul>
              <div className="border-t border-[#070909] p-2 shadow-[inset_0_1px_0_#222a2e]">
                <a href={GITHUB} className="flex items-center gap-3 px-3 py-2.5 text-sm text-silt transition-colors hover:text-mist">
                  <GitHubIcon className="size-4" />
                  GitHub
                </a>
              </div>
            </nav>
          </div>
        )}
      </header>
    </>
  );
}
