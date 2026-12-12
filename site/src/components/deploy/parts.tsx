import type { CSSProperties, ReactNode } from "react";
import { CopyButton } from "@/components/CopyButton";
import { PixelIcon, type IconName } from "@/components/ui/PixelIcon";
import { Words } from "@/components/ui/Words";
import { Rivets } from "@/components/ui/Panel";

export type Kind = "iron" | "cu";
export type Dir = "r" | "l" | "u" | "d";

// Pipe thickness in px, main run and the copper key line
export const T = { iron: 16, cu: 10 } as const;

const svg = (body: string, w: number, h: number) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'>${body}</svg>`)}")`;

// Pits and flakes, two noise layers
const pits = svg(
  "<filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.32' numOctaves='3' seed='4'/><feColorMatrix values='0 0 0 0 .05 0 0 0 0 .02 0 0 0 0 .01 0 0 0 2.4 -1.15'/></filter><rect width='96' height='96' filter='url(#n)'/>",
  96,
  96,
);
const flakes = svg(
  "<filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.55' numOctaves='2' seed='9'/><feColorMatrix values='0 0 0 0 .78 0 0 0 0 .36 0 0 0 0 .12 0 0 0 3 -1.9'/></filter><rect width='80' height='80' filter='url(#n)'/>",
  80,
  80,
);
const crust = svg(
  "<filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.5' numOctaves='2' seed='2'/><feColorMatrix values='0 0 0 0 .55 0 0 0 0 .85 0 0 0 0 .7 0 0 0 2.6 -1.5'/></filter><rect width='80' height='80' filter='url(#n)'/>",
  80,
  80,
);

const IRON_STOPS = "#140a05 0%,#4a2814 14%,#8a4a24 30%,#a8602e 38%,#6e3a1d 54%,#3e2112 78%,#110804 100%";
const CU_STOPS = "#0a1714 0%,#1f4a40 18%,#4f8f7f 34%,#7cb8a6 42%,#33695c 60%,#173830 82%,#08120f 100%";

export const css = `
.dl-pipe{position:absolute;pointer-events:none;box-shadow:0 0 0 1px #070909,0 3px 6px rgb(0 0 0/.5)}
.dl-iron.dl-h{background-image:${pits},${flakes},linear-gradient(180deg,${IRON_STOPS})}
.dl-iron.dl-v{background-image:${pits},${flakes},linear-gradient(90deg,${IRON_STOPS})}
.dl-cu.dl-h{background-image:${pits},${crust},linear-gradient(180deg,${CU_STOPS})}
.dl-cu.dl-v{background-image:${pits},${crust},linear-gradient(90deg,${CU_STOPS})}
.dl-flow{position:absolute;inset:0;opacity:.75}
.dl-flow-r{animation:dl-r 1.8s linear infinite}
.dl-flow-l{animation:dl-l 1.8s linear infinite}
.dl-flow-d{animation:dl-d 1.8s linear infinite}
.dl-flow-u{animation:dl-u 1.8s linear infinite}
@keyframes dl-r{to{background-position:24px 0}}
@keyframes dl-l{to{background-position:-24px 0}}
@keyframes dl-d{to{background-position:0 24px}}
@keyframes dl-u{to{background-position:0 -24px}}
.dl-flange{position:absolute;background:linear-gradient(90deg,#2a1a12,#5a3a28 40%,#3a2418 70%,#1a0f0a);box-shadow:0 0 0 1px #070909,inset 1px 1px 0 rgb(255 220 190/.12)}
.dl-bolt{position:absolute;width:3px;height:3px;background:#8a7a6a;box-shadow:inset -1px -1px 0 #2a1a10}
.dl-moss{position:absolute;pointer-events:none;background:radial-gradient(closest-side,rgb(110 150 56/.95),rgb(80 125 70/.6) 55%,transparent);filter:blur(.4px)}
.dl-stain{position:absolute;pointer-events:none;background:linear-gradient(180deg,rgb(160 78 30/.7),rgb(110 52 20/.35) 45%,transparent);clip-path:polygon(10% 0,90% 0,75% 40%,85% 70%,55% 100%,45% 100%,20% 65%,30% 35%)}
.dl-drip{position:absolute;width:3px;height:4px;background:#b8743e;box-shadow:0 1px 0 #5a2e12;opacity:0;animation:dl-drip 3.6s ease-in infinite}
@keyframes dl-drip{0%{opacity:0;transform:translateY(0)}15%{opacity:.9;transform:translateY(0)}70%{opacity:.8;transform:translateY(26px)}75%,100%{opacity:0;transform:translateY(30px)}}
.dl-water{position:absolute;pointer-events:none;background:linear-gradient(180deg,rgb(60 90 70/.55),#0b1512 35%,#060b09);box-shadow:0 -1px 0 rgb(111 179 162/.25)}
.dl-water::after{content:'';position:absolute;inset:3px 0 auto;height:2px;background:repeating-linear-gradient(90deg,rgb(111 179 162/.35) 0 10px,transparent 10px 38px,rgb(111 179 162/.18) 38px 44px,transparent 44px 90px);animation:dl-r 6s linear infinite}
.dl-grime{position:absolute;pointer-events:none;top:0;background:linear-gradient(180deg,rgb(30 40 30/.9),rgb(40 50 30/.35) 55%,transparent);clip-path:polygon(0 0,100% 0,80% 45%,70% 100%,55% 60%,40% 85%,25% 40%)}
@media (prefers-reduced-motion:reduce){.dl-flow,.dl-drip,.dl-water::after{animation:none}.dl-drip{opacity:.7}}
`;

// Pixel chevrons tiled along the pipe, 24px apart
function chevrons(dir: Dir, t: number, color: string) {
  const h = Math.max(2, Math.round(t * 0.26));
  const m = t / 2;
  const d = {
    r: `M${12 - h / 2} ${m - h}L${12 + h / 2} ${m}L${12 - h / 2} ${m + h}`,
    l: `M${12 + h / 2} ${m - h}L${12 - h / 2} ${m}L${12 + h / 2} ${m + h}`,
    d: `M${m - h} ${12 - h / 2}L${m} ${12 + h / 2}L${m + h} ${12 - h / 2}`,
    u: `M${m - h} ${12 + h / 2}L${m} ${12 - h / 2}L${m + h} ${12 + h / 2}`,
  }[dir];
  const across = dir === "r" || dir === "l";
  return svg(
    `<path d='${d}' fill='none' stroke='${color}' stroke-width='2' stroke-linecap='square' shape-rendering='crispEdges'/>`,
    across ? 24 : t,
    across ? t : 24,
  );
}

// A run of pipe, sized and placed by the caller. Children sit inside it
export function Pipe({
  kind,
  axis,
  flow,
  style,
  children,
}: {
  kind: Kind;
  axis: "h" | "v";
  flow?: Dir;
  style: CSSProperties;
  children?: ReactNode;
}) {
  const t = T[kind];
  return (
    <span
      aria-hidden
      className={`dl-pipe dl-${kind} dl-${axis}`}
      style={{ ...style, ...(axis === "h" ? { height: t } : { width: t }) }}
    >
      {flow && (
        <span
          className={`dl-flow dl-flow-${flow}`}
          style={{ backgroundImage: chevrons(flow, t, kind === "iron" ? "#f2a33a" : "#d6f2e8") }}
        />
      )}
      {children}
    </span>
  );
}

// Bolted ring round a pipe. at is the offset along it
export function Flange({
  kind,
  axis,
  at,
  moss = false,
  drip,
  stain = false,
}: {
  kind: Kind;
  axis: "h" | "v";
  at: string;
  moss?: boolean;
  drip?: number;
  stain?: boolean;
}) {
  const t = T[kind];
  const across = t + 10;
  const box: CSSProperties =
    axis === "h"
      ? { left: at, top: -5, width: 7, height: across, transform: "translateX(-50%)" }
      : { top: at, left: -5, height: 7, width: across, transform: "translateY(-50%)" };
  const bolts =
    axis === "h"
      ? [
          { left: 2, top: 1 },
          { left: 2, bottom: 1 },
        ]
      : [
          { top: 2, left: 1 },
          { top: 2, right: 1 },
        ];
  return (
    <span className="dl-flange" style={box}>
      {bolts.map((b, i) => (
        <span key={i} className="dl-bolt" style={b} />
      ))}
      {moss && (
        <span className="dl-moss" style={axis === "h" ? { left: -6, bottom: -4, width: 20, height: 8 } : { left: -4, top: -6, width: 10, height: 20 }} />
      )}
      {stain && <span className="dl-stain" style={{ left: -3, top: across, width: 13, height: 40 }} />}
      {drip !== undefined && (
        <span className="dl-drip" style={{ left: 2, top: across, animationDelay: `${drip}s` }} />
      )}
    </span>
  );
}

// Square elbow or tee block where runs meet, centred on x y
export function Joint({ kind, x, y }: { kind: Kind; x: number | string; y: number | string }) {
  const s = T[kind] + 8;
  return (
    <span
      aria-hidden
      className="dl-flange"
      style={{ left: x, top: y, width: s, height: s, transform: "translate(-50%,-50%)" }}
    >
      <span className="dl-bolt" style={{ left: 1, top: 1 }} />
      <span className="dl-bolt" style={{ right: 1, top: 1 }} />
      <span className="dl-bolt" style={{ left: 1, bottom: 1 }} />
      <span className="dl-bolt" style={{ right: 1, bottom: 1 }} />
    </span>
  );
}

// Red hand wheel seen face on, chipped paint
export function Wheel({ x, y, size = 26 }: { x: number | string; y: number | string; size?: number }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 26 26"
      width={size}
      height={size}
      shapeRendering="crispEdges"
      className="pointer-events-none absolute drop-shadow-[0_2px_0_#070909]"
      style={{ left: x, top: y, transform: "translate(-50%,-50%)" }}
    >
      <circle cx="13" cy="13" r="10.5" fill="none" stroke="#070909" strokeWidth="4.5" />
      <circle cx="13" cy="13" r="10.5" fill="none" stroke="#8c2a1c" strokeWidth="3" />
      <path d="M13 3v20M3 13h20M6 6l14 14M20 6L6 20" stroke="#070909" strokeWidth="2.6" />
      <path d="M13 3v20M3 13h20M6 6l14 14M20 6L6 20" stroke="#6e2216" strokeWidth="1.4" />
      <rect x="5" y="9" width="2" height="3" fill="#a8602e" />
      <rect x="17" y="3" width="3" height="2" fill="#5a3a28" />
      <rect x="19" y="16" width="2" height="2" fill="#a8602e" />
      <rect x="10" y="10" width="6" height="6" fill="#3a2418" stroke="#070909" strokeWidth="1" />
      <rect x="12" y="12" width="2" height="2" fill="#8a7a6a" />
    </svg>
  );
}

// Junction box on the map: big step number and an icon screen
export function Chamber({
  n,
  icon,
  logo,
  name,
  tag = "DB",
  optional = false,
  compact = false,
}: {
  n?: number;
  icon: IconName;
  logo?: ReactNode;
  name: string;
  tag?: string;
  optional?: boolean;
  compact?: boolean;
}) {
  const screen = (
    <span
      className={`well relative grid shrink-0 place-items-center ${compact ? "size-8" : "size-14"} ${
        optional ? "text-verdigris" : "text-mist"
      }`}
    >
      {logo ? (
        <span className={`glow grid place-items-center ${compact ? "size-[18px]" : "size-8"}`}>{logo}</span>
      ) : (
        <PixelIcon name={icon} className={`glow ${compact ? "size-5" : "size-9"}`} />
      )}
      <span aria-hidden className="scanlines absolute inset-0" />
    </span>
  );
  const number = (
    <span
      className={`font-display leading-none font-black select-none [font-variation-settings:'ROND'_100] ${
        optional ? "text-verdigris" : "glow text-sodium"
      } ${compact ? "text-[26px]" : "text-[60px]"}`}
    >
      {n ?? tag}
    </span>
  );

  if (compact) {
    return (
      <span
        aria-hidden
        className={`bevel absolute top-0 flex h-[76px] w-[42px] flex-col items-center justify-center gap-1.5 ${
          optional ? "border-dashed! border-verdigris/50!" : ""
        }`}
        style={{ left: 15 }}
      >
        {optional ? (
          <span
            className={`font-display leading-none font-black text-verdigris [font-variation-settings:'ROND'_100] ${
              tag.length > 2 ? "text-[13px]" : "text-[17px]"
            }`}
          >
            {tag}
          </span>
        ) : (
          number
        )}
        {screen}
      </span>
    );
  }

  return (
    <span
      aria-hidden
      className={`bevel absolute top-0 left-0 flex h-[112px] w-[200px] flex-col ${
        optional ? "border-dashed! border-verdigris/50!" : ""
      }`}
    >
      <Rivets inset="1" />
      <span className="flex h-[80px] items-center justify-center gap-4 px-4">
        {optional ? (
          <span className="font-display text-[44px] leading-none font-black text-verdigris [font-variation-settings:'ROND'_100]">
            {tag}
          </span>
        ) : (
          number
        )}
        {screen}
      </span>
      <span className="mx-1.5 mb-1.5 flex h-6 items-center justify-center border border-[#070909] bg-[#0a0d0e] font-title text-[14px] font-bold tracking-[0.14em] text-silt uppercase shadow-[inset_0_1px_0_rgb(0_0_0/0.6)]">
        {name}
      </span>
    </span>
  );
}

// Terminal well with a title bar and a copy button
export function Term({
  label,
  lines,
  icon = "terminal",
  prompt = true,
}: {
  label: string;
  lines: string[];
  icon?: IconName;
  prompt?: boolean;
}) {
  return (
    <div className="bevel min-w-0">
      <div className="flex min-h-9 items-center justify-between gap-2 border-b border-[#070909] bg-[linear-gradient(180deg,#1b2225,#13181a)] pr-0.5 pl-2.5 shadow-[inset_0_1px_0_rgb(205_211_204/0.07)] sm:pl-3">
        <span className="flex min-w-0 items-center gap-2">
          <PixelIcon name={icon} className="size-3 text-sodium" />
          <span className="truncate font-mono text-[11px] tracking-[0.04em] text-silt">{label}</span>
        </span>
        <CopyButton text={lines.join("\n")} label={`Copy ${label}`} />
      </div>
      <div className="well relative m-1 sm:m-1.5">
        <pre className="overflow-x-auto px-1.5 py-2.5 font-mono text-xs leading-5 text-mist sm:px-3 sm:py-3 sm:text-[13px] sm:leading-[22px]">
          {lines.map((line) => (
            // wraps on phones like the docs commands, hanging indent past the prompt
            <span
              key={line}
              className={`block max-sm:wrap-break-word max-sm:whitespace-pre-wrap ${prompt ? "max-sm:-indent-[2ch] max-sm:pl-[2ch]" : ""}`}
            >
              {prompt && <span className="mr-[1ch] text-sodium/70 select-none">$</span>}
              <Words text={line} />
            </span>
          ))}
        </pre>
        <span aria-hidden className="scanlines absolute inset-0" />
      </div>
    </div>
  );
}

// Address readout for the live URL
export function LiveWell({ url, scheme = "https://", logo }: { url: string; scheme?: string; logo?: ReactNode }) {
  return (
    <div className="bevel min-w-0 p-1 sm:p-1.5">
      <div className="well relative flex items-center gap-2.5 px-2 py-2.5 font-mono text-[11px] min-[360px]:text-xs sm:px-3 sm:py-3 sm:text-[13px]">
        {logo ? (
          <span className="grid size-3.5 shrink-0 place-items-center text-sodium">{logo}</span>
        ) : (
          <PixelIcon name="cloud" className="size-3.5 shrink-0 text-sodium" />
        )}
        <span className="truncate text-mist">
          <span className={`text-dim ${scheme === "https://" ? "max-[359px]:hidden" : ""}`}>{scheme}</span>
          {url}
        </span>
        <span aria-hidden className="scanlines absolute inset-0" />
      </div>
    </div>
  );
}

// Key line legend: which pipe carries what
export function Legend({
  className = "",
  cu = "env vars",
  cuIcon = "key",
}: {
  className?: string;
  cu?: string;
  cuIcon?: IconName;
}) {
  return (
    <div aria-hidden className={`flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-[11.5px] text-silt ${className}`}>
      <span className="flex items-center gap-2">
        <span className="relative block h-4 w-12">
          <Pipe kind="iron" axis="h" flow="r" style={{ left: 0, right: 0, top: 0 }} />
        </span>
        code
      </span>
      <span className="flex items-center gap-2">
        <span className="relative block h-2.5 w-12">
          <Pipe kind="cu" axis="h" flow="r" style={{ left: 0, right: 0, top: 0 }} />
        </span>
        <PixelIcon name={cuIcon} className="size-3 text-verdigris" />
        {cu}
      </span>
    </div>
  );
}

// Step heading under a map, with an optional tag after it
export function Title({ children, tag }: { children: ReactNode; tag?: string }) {
  return (
    <h4 className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xl leading-7 font-medium text-mist">
      {children}
      {tag && <span className="font-mono text-[12px] leading-5 text-verdigris">{tag}</span>}
    </h4>
  );
}

export function Code({ children }: { children: ReactNode }) {
  return <code className="font-mono text-[0.9em] whitespace-nowrap text-mist">{children}</code>;
}

// Steam logo from simple-icons, fills with the text colour
export function SteamLogo({ className = "size-full" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={`fill-current ${className}`}>
      <path d="M11.979 0C5.678 0 .511 4.86.022 11.037l6.432 2.658c.545-.371 1.203-.59 1.912-.59.063 0 .125.004.188.006l2.861-4.142V8.91c0-2.495 2.028-4.524 4.524-4.524 2.494 0 4.524 2.031 4.524 4.527s-2.03 4.525-4.524 4.525h-.105l-4.076 2.911c0 .052.004.105.004.159 0 1.875-1.515 3.396-3.39 3.396-1.635 0-3.016-1.173-3.331-2.727L.436 15.27C1.862 20.307 6.486 24 11.979 24c6.627 0 11.999-5.373 11.999-12S18.605 0 11.979 0zM7.54 18.21l-1.473-.61c.262.543.714.999 1.314 1.25 1.297.539 2.793-.076 3.332-1.375.263-.63.264-1.319.005-1.949s-.75-1.121-1.377-1.383c-.624-.26-1.29-.249-1.878-.03l1.523.63c.956.4 1.409 1.5 1.009 2.455-.397.957-1.497 1.41-2.454 1.012H7.54zm11.415-9.303c0-1.662-1.353-3.015-3.015-3.015-1.665 0-3.015 1.353-3.015 3.015 0 1.665 1.35 3.015 3.015 3.015 1.663 0 3.015-1.35 3.015-3.015zm-5.273-.005c0-1.252 1.013-2.266 2.265-2.266 1.249 0 2.266 1.014 2.266 2.266 0 1.251-1.017 2.265-2.266 2.265-1.253 0-2.265-1.014-2.265-2.265z" />
    </svg>
  );
}

// Web globe: rim, a meridian and three latitude lines
export function WebGlobe({ className = "size-full" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className={className}>
      <circle cx="12" cy="12" r="10" />
      <ellipse cx="12" cy="12" rx="4.5" ry="10" />
      <path d="M2 12h20M4 6.5c4.5 2 11.5 2 16 0M4 17.5c4.5-2 11.5-2 16 0" />
    </svg>
  );
}
