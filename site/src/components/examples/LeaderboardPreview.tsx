"use client";

import { PixelIcon, type IconName } from "@/components/ui/PixelIcon";
import { Tag } from "@/components/ui/Panel";
import type { PreviewProps } from "./types";
import { Frame, Strip, Usage } from "./ui";

const sample = [
  { id: 1, name: "Gutterby", value: 48210, created_at: "2026-11-28" },
  { id: 2, name: "Pipwick", value: 41875, created_at: "2026-12-02" },
  { id: 3, name: "Mollo", value: 39020, created_at: "2026-11-30" },
  { id: 4, name: "Rusk", value: 30115, created_at: "2026-12-05" },
  { id: 5, name: "Brine", value: 27740, created_at: "2026-11-19" },
  { id: 6, name: "Tinker", value: 22960, created_at: "2026-12-07" },
  { id: 7, name: "Sludge", value: 18305, created_at: "2026-12-01" },
];

// Gold, silver, bronze plates for the top three
const podium = [
  {
    suffix: "st",
    text: "text-sodium",
    plate: "bg-[linear-gradient(180deg,#ffd98a,#f2a33a_45%,#9a5a12)] shadow-[inset_1px_1px_0_#fff3c4,inset_-1px_-1px_0_#5c3406,0_0_14px_rgb(242_163_58/0.35)]",
  },
  {
    suffix: "nd",
    text: "text-[#dfe5de]",
    plate: "bg-[linear-gradient(180deg,#f4f7f2,#aab4ae_45%,#4f5955)] shadow-[inset_1px_1px_0_#ffffff,inset_-1px_-1px_0_#2a3133]",
  },
  {
    suffix: "rd",
    text: "text-[#d98f5a]",
    plate: "bg-[linear-gradient(180deg,#f0b588,#c07040_45%,#5e2f14)] shadow-[inset_1px_1px_0_#ffd2b0,inset_-1px_-1px_0_#3a1a08]",
  },
];

const flow: { name: string; what: string; icon: IconName }[] = [
  { name: "page.tsx", what: "server", icon: "file" },
  { name: "topScores()", what: "top 10", icon: "gear" },
  { name: "public.scores", what: "Supabase", icon: "db" },
];

// Chunky rank plate. Metal for the top three, slate for the rest
function Rank({ i }: { i: number }) {
  const top = podium[i];
  return (
    <span
      className={`flex h-7 w-12 shrink-0 items-baseline max-[359px]:w-10 justify-center gap-px border border-[#070909] pt-0.5 font-sans leading-none font-black italic sm:h-8 sm:w-14 ${
        top ? `${top.plate} text-[#1a1206] [text-shadow:0_1px_0_rgb(255_255_255/0.4)]` : "bevel text-mist [text-shadow:0_2px_0_#070909]"
      }`}
    >
      <span className="text-lg sm:text-xl">{i + 1}</span>
      {top && <span className="text-[10px] uppercase">{top.suffix}</span>}
    </span>
  );
}

// Fake browser bar so it reads as the page in the snippet
function AddressBar() {
  return (
    <div className="flex items-center gap-2 border-b border-[#070909] bg-[linear-gradient(180deg,#1b2225,#13181a)] px-3 py-1.5 shadow-[inset_0_1px_0_rgb(205_211_204/0.07)]">
      <span aria-hidden className="flex gap-1 text-dim">
        <PixelIcon name="arrow" className="size-3 rotate-180" />
        <PixelIcon name="arrow" className="size-3" />
      </span>
      <span className="well flex min-w-0 flex-1 items-center gap-2 px-2 py-1 font-mono text-xs">
        <PixelIcon name="computer" className="size-3 text-dim" />
        <span className="truncate">
          <span className="text-silt">localhost:3000</span>
          <span className="text-mist">/leaderboard</span>
        </span>
      </span>
      <span className="shrink-0">
        <Tag tone="silt">sample rows</Tag>
      </span>
    </div>
  );
}

// Where the rows come from, as boxes and arrows. Down on wide screens and small phones, across between
function Flow({ onShow }: { onShow: () => void }) {
  return (
    <ol
      role="group"
      aria-label="Where the rows come from"
      tabIndex={0}
      onFocus={onShow}
      onPointerEnter={onShow}
      className="flex items-center justify-between gap-1 border-t border-seam px-3 py-4 focus-visible:outline-offset-[-2px] max-[389px]:flex-col max-[389px]:gap-1.5 sm:flex-col sm:justify-center sm:gap-1.5 sm:border-t-0 sm:border-l sm:px-4"
    >
      {flow.map((step, i) => (
        <li key={step.name} className="flex min-w-0 items-center gap-1 max-[389px]:w-full max-[389px]:flex-col max-[389px]:gap-1.5 sm:w-full sm:flex-col sm:gap-1.5">
          {i > 0 && <PixelIcon name="arrow" className="size-3 shrink-0 text-sodium max-[389px]:rotate-90 sm:rotate-90" />}
          <span className="bevel flex min-w-0 flex-col items-center gap-1 px-2 py-2 max-[389px]:w-full max-[389px]:flex-row max-[389px]:gap-2.5 max-[389px]:px-3 sm:w-full sm:flex-row sm:gap-2.5 sm:px-3">
            <span className="grid size-7 shrink-0 place-items-center border border-[#070909] bg-[#0b0e10] text-sodium">
              <PixelIcon name={step.icon} className="size-4" />
            </span>
            <span className="flex max-w-full min-w-0 flex-col items-center max-[389px]:items-start sm:items-start">
              <span className="max-w-full truncate font-mono text-[11px] text-mist sm:text-xs">{step.name}</span>
              <span className="font-mono text-[11px] leading-4 text-silt">{step.what}</span>
            </span>
          </span>
        </li>
      ))}
    </ol>
  );
}

export default function LeaderboardPreview({ setFocus }: PreviewProps) {
  const showRows = () => setFocus("rows", true);

  return (
    <>
      <Frame flow className="bg-[radial-gradient(ellipse_at_50%_0%,#151c1f,#070909_70%)]">
        <div className="grid h-full grid-cols-[minmax(0,1fr)] sm:grid-cols-[minmax(0,1fr)_12.5rem]">
          <div
            role="group"
            aria-label="Rendered page"
            tabIndex={0}
            onFocus={showRows}
            onPointerEnter={showRows}
            className="flex min-w-0 flex-col focus-visible:outline-offset-[-2px]"
          >
            <AddressBar />
            <div className="flex-1 px-3 py-3 sm:px-6">
              <div className="mb-3 flex items-center justify-center gap-2 sm:gap-3">
                <PixelIcon name="trophy" className="size-4 text-sodium" />
                <span className="font-display text-xl leading-none tracking-[0.14em] whitespace-nowrap text-sodium uppercase glow max-[359px]:text-lg max-[359px]:tracking-[0.08em] sm:text-2xl">
                  High scores
                </span>
                <PixelIcon name="trophy" className="size-4 text-sodium" />
              </div>
              <ol className="mx-auto flex max-w-md flex-col gap-1">
                {sample.map((score, i) => {
                  const top = podium[i];
                  return (
                    <li
                      key={score.id}
                      className={`flex items-center gap-3 border-y border-transparent py-0.5 pr-2 max-[359px]:gap-2 max-[359px]:pr-1 ${top ? "bg-[linear-gradient(90deg,rgb(205_211_204/0.06),transparent)]" : i % 2 ? "" : "bg-mist/[0.025]"}`}
                    >
                      <Rank i={i} />
                      <span className={`min-w-0 flex-1 truncate font-mono text-sm ${top ? top.text : "text-mist"}`}>{score.name}</span>
                      <span className={`font-display text-xl leading-7 tabular-nums max-[359px]:text-lg sm:text-2xl sm:leading-8 ${top ? `${top.text} glow` : "text-mist"}`}>
                        {score.value}
                      </span>
                      <time dateTime={score.created_at} className="w-10 text-right font-mono text-[11px] text-silt sm:w-20">
                        <span className="sm:hidden">{score.created_at.slice(5)}</span>
                        <span className="hidden sm:inline">{score.created_at}</span>
                      </time>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
          <Flow onShow={() => setFocus("fetch", true)} />
        </div>
      </Frame>
      <Strip>
        <Usage>
          topScores() runs{" "}
          <span className="text-mist">
            supabase.from(&quot;scores&quot;).select(&quot;id, value, created_at&quot;).order(&quot;value&quot;, {"{"} ascending: false {"}"}).limit(10)
          </span>
        </Usage>
      </Strip>
    </>
  );
}
