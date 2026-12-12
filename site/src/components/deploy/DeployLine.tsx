"use client";

import type { ReactNode } from "react";
import { useProjectName } from "@/components/ProjectName";
import { PixelIcon, type IconName } from "@/components/ui/PixelIcon";
import { Chamber, Code, Flange, Joint, Legend, LiveWell, Pipe, T, Term, Title, WebGlobe, Wheel } from "./parts";

const ENV_VARS = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"];

type Stop = { n: number; icon: IconName; title: string; line: ReactNode; extra: ReactNode };

function stopsFor(name: string): Stop[] {
  return [
    {
      n: 1,
      icon: "computer",
      title: "Your machine",
      line: "Make the project. It runs on localhost:3000.",
      extra: <Term label="~" lines={[`npm create sewer@latest ${name}`, `cd ${name}`, "npm run dev"]} />,
    },
    {
      n: 2,
      icon: "branch",
      title: "GitHub",
      line: "Make an empty repo, then push to it.",
      extra: <Term label={`~/${name}`} lines={["git remote add origin <your-repo-url>", "git push -u origin main"]} />,
    },
    {
      n: 3,
      icon: "cloud",
      title: "Vercel",
      line: "Import the repo. Every push deploys.",
      extra: <LiveWell url={`${name}.vercel.app`} />,
    },
  ];
}

const dbLine = (
  <>
    Create a project. Add its URL and publishable key to <Code>.env.local</Code> and to Vercel. Then push the schema.
  </>
);

// Where the two keys go, as stamped tags
function Feeds() {
  const chip = (n: number, label: string) => (
    <span className="inline-flex h-6 items-center gap-1.5 border border-verdigris/50 bg-verdigris/10 pr-2 font-mono text-[11px] tracking-normal text-verdigris normal-case">
      <span className="grid h-full w-5 place-items-center bg-verdigris/20 font-display font-black text-mist">{n}</span>
      {label}
    </span>
  );
  return (
    <p className="flex flex-wrap items-center gap-2 font-mono text-[11.5px] text-silt">
      <PixelIcon name="key" className="size-3.5 text-verdigris" />
      Env vars go to
      {chip(1, ".env.local")}
      {chip(3, "Vercel")}
    </p>
  );
}

function dbExtra(name: string) {
  return {
    env: <Term label=".env.local" icon="file" prompt={false} lines={ENV_VARS.map((v) => `${v}=`)} />,
    cmds: (
      <Term
        label={`~/${name}`}
        lines={["npx supabase login", "npx supabase init", "npx supabase link", "npx supabase db push"]}
      />
    ),
  };
}

const IRON_TOP = 40 - T.iron / 2;
const CU_TOP = 40 - T.cu / 2;

export function DeployLine() {
  const { name } = useProjectName();
  const stops = stopsFor(name);
  const db = dbExtra(name);

  return (
    <div>
      <Wide stops={stops} db={db} />
      <Narrow stops={stops} db={db} />
    </div>
  );
}

type Props = { stops: Stop[]; db: ReturnType<typeof dbExtra> };

// Desktop: a map of the run left to right, then the steps under each box
function Wide({ stops, db }: Props) {
  return (
    <div className="hidden xl:block">
      <div aria-hidden className="stone relative overflow-hidden border border-[#070909] p-6 pb-8 shadow-[inset_0_0_80px_rgb(0_0_0/0.85),0_0_0_1px_#222a2e]">
        <span aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,rgb(12_15_17/0.35),rgb(12_15_17/0.8))]" />
        <span aria-hidden className="dl-moss absolute -bottom-3 -left-4 h-10 w-40 opacity-50" />
        <span aria-hidden className="dl-moss absolute -top-2 right-24 h-6 w-28 opacity-30" />
        {[
          [7, 18, 70],
          [31, 10, 44],
          [52, 24, 90],
          [77, 12, 56],
          [93, 16, 64],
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
                  <Flange kind="iron" axis="h" at={i === 0 ? "46%" : "58%"} moss={i === 1} drip={i * 1.7} stain />
                  <Flange kind="iron" axis="h" at="calc(100% - 4px)" moss={i === 0} />
                </Pipe>
              ) : (
                <>
                  <Pipe kind="iron" axis="h" flow="r" style={{ left: 200, right: 52, top: IRON_TOP }}>
                    <Flange kind="iron" axis="h" at="4px" />
                    <Flange kind="iron" axis="h" at="40%" drip={0.9} stain />
                    <Flange kind="iron" axis="h" at="calc(100% - 4px)" />
                  </Pipe>
                  <Outlet />
                </>
              )}
              <Chamber n={s.n} icon={s.icon} name={s.title} />
            </div>
          ))}
        </div>

        <div className="relative mt-16 grid h-[112px] grid-cols-3 gap-x-12">
          <div className="relative">
            <Riser />
            <Pipe kind="cu" axis="h" flow="l" style={{ left: 100, right: -48, top: CU_TOP }}>
              <Flange kind="cu" axis="h" at="30%" moss drip={2.2} />
              <Flange kind="cu" axis="h" at="calc(100% - 4px)" />
            </Pipe>
            <Wheel x="calc(100px + (100% - 52px) * 0.68)" y={40} size={32} />
            <Joint kind="cu" x={100} y={40} />
            <KeyTag label=".env.local" />
          </div>
          <div className="relative">
            <Pipe kind="cu" axis="h" flow="r" style={{ left: 200, right: -48, top: CU_TOP }}>
              <Flange kind="cu" axis="h" at="4px" />
              <Flange kind="cu" axis="h" at="64%" stain />
            </Pipe>
            <Chamber icon="db" name="Supabase" optional />
          </div>
          <div className="relative">
            <Riser />
            <Pipe kind="cu" axis="h" flow="r" style={{ left: 0, width: 100, top: CU_TOP }} />
            <Joint kind="cu" x={100} y={40} />
            <KeyTag label="Vercel env" />
            <Legend className="absolute right-0 bottom-0 flex-col items-end!" />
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
          <Title tag="optional">Supabase</Title>
          <p className="mt-1.5 text-[15px] leading-relaxed text-silt">{dbLine}</p>
          <div className="mt-4">
            <Feeds />
          </div>
        </div>
        <div className="min-w-0">{db.env}</div>
        <div className="min-w-0">{db.cmds}</div>
      </div>
    </div>
  );
}

// Copper line rising from the key run into the bottom of a box above
function Riser() {
  return (
    <Pipe kind="cu" axis="v" flow="u" style={{ left: 100 - T.cu / 2, top: -64, height: 64 + 40 }}>
      <Flange kind="cu" axis="v" at="4px" />
    </Pipe>
  );
}

function KeyTag({ label }: { label: string }) {
  return (
    <span className="absolute top-[-46px] left-[114px] flex h-6 items-center gap-1.5 border border-verdigris/50 bg-tar px-1.5 font-mono text-[11px] text-verdigris">
      <PixelIcon name="key" className="size-3" />
      {label}
    </span>
  );
}

// End of the run, lit with a globe
function Outlet() {
  return (
    <span aria-hidden className="absolute right-0 flex flex-col items-center gap-1.5" style={{ top: 40 - 22 }}>
      <span className="bevel relative grid h-11 w-[52px] place-items-center">
        <span className="grid h-7 w-9 place-items-center bg-sodium/80 text-[#2a1a10] shadow-[0_0_18px_rgb(242_163_58/0.55)]">
          <WebGlobe className="size-5" />
        </span>
      </span>
      <span className="glow font-title text-[14px] font-bold tracking-[0.14em] whitespace-nowrap text-sodium uppercase">
        On Web
      </span>
    </span>
  );
}

// Mobile and tablet: the run goes down a shaft on the left
function Narrow({ stops, db }: Props) {
  const mid = 36;
  const riser = 2;
  return (
    <div className="xl:hidden">
      <Legend className="mb-6" />
      <ol className="relative grid grid-cols-[60px_minmax(0,1fr)] gap-x-2 sm:gap-x-6">
        <span
          aria-hidden
          className="stone absolute inset-y-0 left-0 w-[60px] [mask-image:linear-gradient(180deg,#000_85%,transparent)] shadow-[inset_0_0_24px_rgb(0_0_0/0.9)] after:absolute after:inset-0 after:bg-tar/50"
        />
        {stops.map((s, i) => (
          <li key={s.n} className="contents">
            <div className="relative min-h-[150px]">
              {/* key line on the far left, rising */}
              <Pipe kind="cu" axis="v" flow="u" style={{ left: riser, top: i === 0 ? 38 : 0, bottom: 0 }}>
                {i === 1 && <Flange kind="cu" axis="v" at="50%" moss />}
              </Pipe>
              {i !== 1 && (
                <>
                  <Pipe kind="cu" axis="h" style={{ left: riser, width: 15 - riser, top: 38 - T.cu / 2 }} />
                  <Joint kind="cu" x={riser + T.cu / 2} y={38} />
                </>
              )}
              {i < 2 ? (
                <Pipe kind="iron" axis="v" flow="d" style={{ left: mid - T.iron / 2, top: 76, bottom: 0 }}>
                  <Flange kind="iron" axis="v" at="6px" />
                  <Flange kind="iron" axis="v" at="55%" moss={i === 0} drip={i * 1.4} />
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
              <Chamber n={s.n} icon={s.icon} name={s.title} compact />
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
            <Chamber icon="db" name="Supabase" optional compact />
          </div>
          <div className="min-w-0 pt-1">
            <Title tag="optional">Supabase</Title>
            <p className="mt-1 text-[15px] leading-relaxed text-silt">{dbLine}</p>
            <div className="mt-3">
              <Feeds />
            </div>
            <div className="mt-4 max-w-xl space-y-3">
              {db.env}
              {db.cmds}
            </div>
          </div>
        </li>
      </ol>
    </div>
  );
}
