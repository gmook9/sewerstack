"use client";

import type { ReactNode } from "react";
import { useProjectName } from "@/components/ProjectName";
import { PixelIcon, type IconName } from "@/components/ui/PixelIcon";
import { Chamber, Code, Flange, Joint, Legend, LiveWell, Pipe, SteamLogo, T, Term, Title, Wheel } from "./parts";

type Stop = { n: number; icon: IconName; logo?: ReactNode; title: string; line: ReactNode; extra: ReactNode };

function stopsFor(name: string): Stop[] {
  return [
    {
      n: 1,
      icon: "computer",
      title: "Your machine",
      line: (
        <>
          Set <Code>output: &quot;export&quot;</Code> in <Code>next.config.ts</Code>. The build lands in <Code>out/</Code>.
        </>
      ),
      extra: <Term label={`~/${name}`} lines={["npm run build"]} />,
    },
    {
      n: 2,
      icon: "frame",
      title: "Electron",
      line: (
        <>
          Serve <Code>out/</Code> from <Code>electron/main.mjs</Code>. Pack a game folder.
        </>
      ),
      extra: <Term label={`~/${name}`} lines={["npx electron-builder --win dir"]} />,
    },
    {
      n: 3,
      icon: "gamepad",
      logo: <SteamLogo />,
      title: "Steam",
      line: (
        <>
          Sign up on Steamworks. Upload <Code>dist/win-unpacked/</Code> with SteamCMD.
        </>
      ),
      extra: <LiveWell scheme="steam://" url="run/<app-id>" logo={<SteamLogo />} />,
    },
  ];
}

const sdkLine = "Add it for achievements and the overlay.";
const sdkCmd = (name: string) => <Term label={`~/${name}`} lines={["npm add steamworks.js"]} />;

// Opens the Ship to Steam chapter in the docs
function DocsLink() {
  return (
    <a
      href="#docs-steam"
      onClick={() => {
        // Same hash twice fires no hashchange, so nudge the manual
        if (window.location.hash === "#docs-steam") window.dispatchEvent(new HashChangeEvent("hashchange"));
      }}
      className="btn-game"
    >
      <PixelIcon name="book" className="size-3.5 text-sodium" />
      Ship to Steam in the docs
      <span aria-hidden>▶</span>
    </a>
  );
}

const IRON_TOP = 40 - T.iron / 2;
const CU_TOP = 40 - T.cu / 2;

export function SteamLine() {
  const { name } = useProjectName();
  const stops = stopsFor(name);
  return (
    <div>
      <Wide stops={stops} name={name} />
      <Narrow stops={stops} name={name} />
    </div>
  );
}

type Props = { stops: Stop[]; name: string };

// Desktop: same map as the web run, Steam at the end
function Wide({ stops, name }: Props) {
  return (
    <div className="hidden xl:block">
      <div aria-hidden className="stone relative overflow-hidden border border-[#070909] p-6 pb-8 shadow-[inset_0_0_80px_rgb(0_0_0/0.85),0_0_0_1px_#222a2e]">
        <span aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,rgb(12_15_17/0.35),rgb(12_15_17/0.8))]" />
        <span aria-hidden className="dl-moss absolute -right-4 -bottom-3 h-10 w-44 opacity-50" />
        <span aria-hidden className="dl-moss absolute -top-2 left-40 h-6 w-28 opacity-30" />
        {[
          [11, 14, 60],
          [38, 20, 84],
          [61, 10, 46],
          [84, 18, 72],
        ].map(([x, w, h]) => (
          <span key={x} aria-hidden className="dl-grime" style={{ left: `${x}%`, width: w, height: h }} />
        ))}
        <span aria-hidden className="dl-water inset-x-0 bottom-0 h-4" />

        <div className="relative grid h-[112px] grid-cols-3 gap-x-12">
          {stops.map((s, i) => (
            <div key={s.n} className="relative">
              {i < 2 ? (
                <Pipe kind="iron" axis="h" flow="r" style={{ left: 200, right: -48, top: IRON_TOP }}>
                  <Flange kind="iron" axis="h" at="4px" />
                  <Flange kind="iron" axis="h" at={i === 0 ? "54%" : "42%"} moss={i === 0} drip={0.6 + i * 1.5} stain />
                  <Flange kind="iron" axis="h" at="calc(100% - 4px)" moss={i === 1} />
                </Pipe>
              ) : (
                <>
                  <Pipe kind="iron" axis="h" flow="r" style={{ left: 200, right: 52, top: IRON_TOP }}>
                    <Flange kind="iron" axis="h" at="4px" />
                    <Flange kind="iron" axis="h" at="55%" drip={1.2} stain />
                    <Flange kind="iron" axis="h" at="calc(100% - 4px)" />
                  </Pipe>
                  <Outlet />
                </>
              )}
              <Chamber n={s.n} icon={s.icon} logo={s.logo} name={s.title} />
            </div>
          ))}
        </div>

        <div className="relative mt-16 grid h-[112px] grid-cols-3 gap-x-12">
          <div className="relative" />
          <div className="relative">
            {/* straight up into the Electron box */}
            <Pipe kind="cu" axis="v" flow="u" style={{ left: 100 - T.cu / 2, top: -64, height: 64 }}>
              <Flange kind="cu" axis="v" at="4px" />
              <Flange kind="cu" axis="v" at="calc(100% - 4px)" />
            </Pipe>
            <Tag label="in the app" icon="frame" />
            <Pipe kind="cu" axis="h" flow="r" style={{ left: 200, right: -48, top: CU_TOP }}>
              <Flange kind="cu" axis="h" at="4px" />
              <Flange kind="cu" axis="h" at="58%" moss drip={2.1} />
            </Pipe>
            <Chamber icon="trophy" tag="SDK" name="steamworks.js" optional />
          </div>
          <div className="relative">
            <Pipe kind="cu" axis="v" flow="u" style={{ left: 100 - T.cu / 2, top: -64, height: 64 + 40 }}>
              <Flange kind="cu" axis="v" at="4px" />
            </Pipe>
            <Pipe kind="cu" axis="h" flow="r" style={{ left: 0, width: 100, top: CU_TOP }} />
            <Wheel x={56} y={40} size={28} />
            <Joint kind="cu" x={100} y={40} />
            <Tag label="achievements" icon="trophy" />
            <Legend cu="Steam API" cuIcon="trophy" className="absolute right-0 bottom-0 flex-col items-end!" />
          </div>
        </div>
      </div>

      <ol className="mt-10 grid grid-cols-3 gap-x-12 px-6">
        {stops.map((s) => (
          <li key={s.n} className="min-w-0">
            <Title>
              <span className="sr-only">Step {s.n}:</span>
              {s.title}
            </Title>
            <p className="mt-1.5 text-[15px] leading-relaxed text-silt">{s.line}</p>
            <div className="mt-4">{s.extra}</div>
          </li>
        ))}
      </ol>

      <div className="mt-12 grid grid-cols-3 gap-x-12 border-t border-dashed border-verdigris/30 px-6 pt-8">
        <div className="min-w-0">
          <Title tag="optional">steamworks.js</Title>
          <p className="mt-1.5 text-[15px] leading-relaxed text-silt">{sdkLine}</p>
        </div>
        <div className="min-w-0">{sdkCmd(name)}</div>
        <div className="min-w-0">
          <DocsLink />
        </div>
      </div>
    </div>
  );
}

function Tag({ label, icon }: { label: string; icon: IconName }) {
  return (
    <span className="absolute top-[-46px] left-[114px] flex h-6 items-center gap-1.5 border border-verdigris/50 bg-tar px-1.5 font-mono text-[11px] text-verdigris">
      <PixelIcon name={icon} className="size-3" />
      {label}
    </span>
  );
}

// End of the run, lit with the Steam mark
function Outlet() {
  return (
    <span aria-hidden className="absolute right-0 flex flex-col items-center gap-1.5" style={{ top: 40 - 22 }}>
      <span className="bevel relative grid h-11 w-[52px] place-items-center">
        <span className="grid h-7 w-9 place-items-center bg-sodium/80 text-[#2a1a10] shadow-[0_0_18px_rgb(242_163_58/0.55)]">
          <SteamLogo className="size-5" />
        </span>
      </span>
      <span className="glow font-title text-[14px] font-bold tracking-[0.14em] whitespace-nowrap text-sodium uppercase">
        On Steam
      </span>
    </span>
  );
}

// Mobile and tablet: down a shaft on the left, like the web run
function Narrow({ stops, name }: Props) {
  const mid = 36;
  const riser = 2;
  return (
    <div className="xl:hidden">
      <Legend cu="Steam API" cuIcon="trophy" className="mb-6" />
      <ol className="relative grid grid-cols-[60px_minmax(0,1fr)] gap-x-2 sm:gap-x-6">
        <span
          aria-hidden
          className="stone absolute inset-y-0 left-0 w-[60px] [mask-image:linear-gradient(180deg,#000_85%,transparent)] shadow-[inset_0_0_24px_rgb(0_0_0/0.9)] after:absolute after:inset-0 after:bg-tar/50"
        />
        {stops.map((s, i) => (
          <li key={s.n} className="contents">
            <div className="relative min-h-[150px]">
              {/* Steam API line on the far left, rising into boxes 2 and 3 */}
              {i > 0 && (
                <>
                  <Pipe kind="cu" axis="v" flow="u" style={{ left: riser, top: i === 1 ? 38 : 0, bottom: 0 }}>
                    {i === 2 && <Flange kind="cu" axis="v" at="70%" moss />}
                  </Pipe>
                  <Pipe kind="cu" axis="h" style={{ left: riser, width: 15 - riser, top: 38 - T.cu / 2 }} />
                  <Joint kind="cu" x={riser + T.cu / 2} y={38} />
                </>
              )}
              {i < 2 ? (
                <Pipe kind="iron" axis="v" flow="d" style={{ left: mid - T.iron / 2, top: 76, bottom: 0 }}>
                  <Flange kind="iron" axis="v" at="6px" />
                  <Flange kind="iron" axis="v" at="50%" moss={i === 1} drip={0.5 + i * 1.4} />
                </Pipe>
              ) : (
                <>
                  <Pipe kind="iron" axis="v" flow="d" style={{ left: mid - T.iron / 2, top: 76, height: 30 }} />
                  <span
                    aria-hidden
                    className="absolute h-3 w-6 bg-sodium/85 shadow-[0_0_14px_rgb(242_163_58/0.6)]"
                    style={{ left: mid - 12, top: 106 }}
                  />
                </>
              )}
              <Chamber n={s.n} icon={s.icon} logo={s.logo} name={s.title} compact />
            </div>
            <div className="min-w-0 pt-1 pb-10">
              <Title>
                <span className="sr-only">Step {s.n}:</span>
                {s.title}
              </Title>
              <p className="mt-1 text-[15px] leading-relaxed text-silt">{s.line}</p>
              <div className="mt-3 max-w-xl">{s.extra}</div>
            </div>
          </li>
        ))}
        <li className="contents">
          <div className="relative">
            <Pipe kind="cu" axis="v" flow="u" style={{ left: riser, top: 0, height: 38 + T.cu / 2 }} />
            <Pipe kind="cu" axis="h" style={{ left: riser, width: 15 - riser, top: 38 - T.cu / 2 }} />
            <Joint kind="cu" x={riser + T.cu / 2} y={38} />
            <Wheel x={riser + T.cu / 2} y={14} size={20} />
            <Chamber icon="trophy" tag="SDK" name="steamworks.js" optional compact />
          </div>
          <div className="min-w-0 pt-1">
            <Title tag="optional">steamworks.js</Title>
            <p className="mt-1 text-[15px] leading-relaxed text-silt">{sdkLine}</p>
            <div className="mt-3 max-w-xl">{sdkCmd(name)}</div>
          </div>
        </li>
      </ol>
      <div className="mt-10">
        <DocsLink />
      </div>
    </div>
  );
}
