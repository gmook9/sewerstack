import type { ReactNode } from "react";
import { PixelIcon, type IconName } from "./PixelIcon";

// Bolt heads on the corners of a plate
export function Rivets({ inset = "1.5" }: { inset?: "1" | "1.5" | "2" }) {
  const spots = {
    "1": ["top-1 left-1", "top-1 right-1", "bottom-1 left-1", "bottom-1 right-1"],
    "1.5": ["top-1.5 left-1.5", "top-1.5 right-1.5", "bottom-1.5 left-1.5", "bottom-1.5 right-1.5"],
    "2": ["top-2 left-2", "top-2 right-2", "bottom-2 left-2", "bottom-2 right-2"],
  }[inset];
  return (
    <>
      {spots.map((spot) => (
        <span
          key={spot}
          aria-hidden
          className={`pointer-events-none absolute size-[5px] bg-[#3a4448] shadow-[inset_-1px_-1px_0_#0a0d0e,inset_1px_1px_0_#5a6468] ${spot}`}
        />
      ))}
    </>
  );
}

// Title bar like a PS2 menu window: icon, label, and room on the right
export function PanelBar({
  icon,
  title,
  sub,
  right,
  className = "",
}: {
  icon?: IconName;
  title: ReactNode;
  sub?: ReactNode;
  right?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`flex min-h-10 items-center justify-between gap-3 border-b border-[#070909] bg-[linear-gradient(180deg,#1b2225,#13181a)] py-1.5 pr-2 pl-3 shadow-[inset_0_1px_0_rgb(205_211_204/0.07),0_1px_0_#222a2e] sm:pl-4 ${className}`}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        {icon && <PixelIcon name={icon} className="size-3.5 text-sodium" />}
        <span className="truncate font-mono text-xs tracking-[0.1em] text-mist uppercase">{title}</span>
        {sub && <span className="hidden truncate font-mono text-xs text-silt sm:inline">{sub}</span>}
      </div>
      {right && <div className="flex shrink-0 items-center gap-1">{right}</div>}
    </div>
  );
}

// Bevelled window with an optional title bar
export function Panel({
  icon,
  title,
  sub,
  right,
  children,
  className = "",
  rivets = false,
}: {
  icon?: IconName;
  title?: ReactNode;
  sub?: ReactNode;
  right?: ReactNode;
  children: ReactNode;
  className?: string;
  rivets?: boolean;
}) {
  return (
    <div className={`bevel relative min-w-0 ${className}`}>
      {rivets && <Rivets />}
      {title !== undefined && <PanelBar icon={icon} title={title} sub={sub} right={right} />}
      {children}
    </div>
  );
}

// Small stamped label, like paint on a pipe
export function Tag({ children, tone = "verdigris" }: { children: ReactNode; tone?: "verdigris" | "sodium" | "silt" }) {
  const tones = {
    verdigris: "border-verdigris/50 bg-verdigris/10 text-verdigris",
    sodium: "border-sodium/50 bg-sodium/10 text-sodium",
    silt: "border-seam bg-tar text-silt",
  }[tone];
  return (
    <span className={`inline-flex h-5 items-center border px-1.5 font-mono text-[11.5px] leading-none ${tones}`}>
      {children}
    </span>
  );
}
