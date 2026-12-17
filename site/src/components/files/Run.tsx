"use client";

import { useRef, useState, type ReactNode, type Ref } from "react";
import { CopyButton } from "../CopyButton";
import { useProjectName } from "../ProjectName";
import { Panel, PanelBar, Tag } from "../ui/Panel";
import { PixelIcon, type IconName } from "../ui/PixelIcon";
import { useReplay } from "./useReplay";

type Line = { prefix: string; name: string; dir: boolean; path: string };
export type Note = { tag: string; text: string };
export type Script = { name: string; runs: string; what: string };

const SCENE = "src/scenes/Intro.tsx";
const SPINNER = ["◒", "◐", "◓", "◑"];

// Real output from an npm install of the template
const NPM_OUTPUT = [
  "",
  "added 584 packages, and audited 591 packages in 32s",
  "",
  "185 packages are looking for funding",
  "  run `npm fund` for details",
];

// When each step of the run starts, in ms
function timeline(command: string, files: number) {
  const typed = 300 + command.length * 22;
  const intro = typed + 250;
  const ask0 = intro + 250;
  const ans0 = ask0 + 600;
  const ask1 = ans0 + 150;
  const ans1 = ask1 + 600;
  const ask2 = ans1 + 150;
  const ans2 = ask2 + 550;
  const copy = ans2 + 150;
  const created = copy + Math.max(800, (files + 1) * 16 + 200);
  const install = created + 200;
  const npm = install + 700;
  const git = npm + NPM_OUTPUT.length * 60 + 600;
  const next = git + 350;
  const outro = next + 350;
  return {
    typed,
    intro,
    ask0,
    ans0,
    ask1,
    ans1,
    ask2,
    ans2,
    copy,
    created,
    install,
    npm,
    git,
    next,
    outro,
  };
}

export function Run({
  lines,
  notes,
  scripts,
  version,
}: {
  lines: Line[];
  notes: Record<string, Note>;
  scripts: Script[];
  version: string;
}) {
  const { name } = useProjectName();
  const [active, setActive] = useState(SCENE);
  const [closed, setClosed] = useState<Set<string>>(() => new Set());
  const replayButton = useRef<HTMLButtonElement>(null);
  const command = `npm create sewer@latest ${name}`;
  const at = timeline(command, lines.length);
  const end = at.outro;
  const { ref, t, playing, canReplay, replay, skip } =
    useReplay<HTMLDivElement>(Object.values(at));

  const select = (path: string) => {
    // open the folders above it first
    setClosed((c) => new Set([...c].filter((p) => !path.startsWith(`${p}/`))));
    setActive(path);
    requestAnimationFrame(() =>
      document.getElementById(`file:${path}`)?.focus(),
    );
  };

  // tree lights up while the copy spinner runs
  const shown =
    t < at.copy
      ? 0
      : Math.min(lines.length + 1, Math.floor((t - at.copy) / 16) + 1);
  const progress = Math.round((Math.min(t, end) / end) * 100);

  return (
    <div className="space-y-10 sm:space-y-12">
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div ref={ref} className="min-w-0 lg:sticky lg:top-[88px]">
          <Panel
            icon="terminal"
            title={<span className="normal-case">Terminal</span>}
            sub={`~/${name}`}
            rivets
            right={
              <>
                {playing && (
                  <IconButton
                    icon="skip"
                    label="Skip"
                    onClick={() => {
                      skip();
                      replayButton.current?.focus();
                    }}
                  />
                )}
                {canReplay && (
                  <IconButton
                    ref={replayButton}
                    icon="replay"
                    label="Replay"
                    onClick={replay}
                  />
                )}
              </>
            }
          >
            {/* CRT in its bezel */}
            <div className="p-2.5 sm:p-3.5">
              <div className="well relative overflow-hidden rounded-[10px]">
                <Terminal
                  t={t}
                  at={at}
                  command={command}
                  name={name}
                  version={version}
                  onScene={() => select(SCENE)}
                />
                <div aria-hidden className="scanlines absolute inset-0" />
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-0 rounded-[10px] bg-[radial-gradient(ellipse_at_center,transparent_55%,rgb(0_0_0/0.5))] shadow-[inset_0_0_24px_rgb(0_0_0/0.7)]"
                />
              </div>
              <div className="mt-2.5 flex items-center gap-3 px-1 font-mono text-[11px] text-silt">
                <PixelIcon
                  name={playing ? "play" : "check"}
                  className={`size-3 shrink-0 ${playing ? "text-sodium" : "text-verdigris"}`}
                />
                <span
                  aria-hidden
                  className="well relative h-2 min-w-0 flex-1 overflow-hidden"
                >
                  <span
                    className="absolute inset-y-0 left-0 bg-[repeating-linear-gradient(90deg,#f2a33a_0_6px,transparent_6px_8px)] opacity-80"
                    style={{ width: `${progress}%` }}
                  />
                </span>
                <span aria-hidden className="w-9 shrink-0 text-right tabular-nums">
                  {progress}%
                </span>
              </div>
            </div>
          </Panel>
        </div>

        <Tree
          lines={lines}
          notes={notes}
          name={name}
          shown={shown}
          active={active}
          setActive={setActive}
          closed={closed}
          setClosed={setClosed}
        />
      </div>

      <Scripts scripts={scripts} />
    </div>
  );
}

function IconButton({
  icon,
  label,
  onClick,
  ref,
}: {
  icon: IconName;
  label: string;
  onClick: () => void;
  ref?: Ref<HTMLButtonElement>;
}) {
  return (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="btn-game size-8 min-h-0! p-0!"
    >
      <PixelIcon name={icon} className="size-3.5" />
    </button>
  );
}

function Terminal({
  t,
  at,
  command,
  name,
  version,
  onScene,
}: {
  t: number;
  at: ReturnType<typeof timeline>;
  command: string;
  name: string;
  version: string;
  onScene: () => void;
}) {
  const typing = t < at.typed;
  const chars = Math.max(0, Math.floor((t - 300) / 22));
  const frame = Math.floor(Math.max(0, t - at.copy) / 80);
  const dots = ".".repeat(Math.min(3, Math.floor((frame % 33) * 0.125)));

  const steps = [`cd ${name}`, "npm run dev"];
  const inner = Math.max(...steps.map((s) => s.length), 4) + 4;

  const bar = <Pipe />;
  const done = <G className="text-verdigris">◇</G>;

  const confirm = (ask: number, answer: number, message: string) =>
    t >= ask && (
      <>
        <L>{bar}</L>
        <L>
          {t < answer ? <G className="text-verdigris">◆</G> : done}
          {"  "}
          <span className="text-mist">{message}</span>
        </L>
        {t < answer ? (
          <>
            <L>
              <Pipe className="bg-verdigris" />
              {"  "}
              <G className="text-verdigris">●</G>{" "}
              <span className="text-mist">Yes</span>{" "}
              <span className="text-silt">
                / <G>○</G> No
              </span>
            </L>
            <L>
              <Pipe kind="end" className="bg-verdigris" />
            </L>
          </>
        ) : (
          <L>
            {bar}
            {"  "}
            <span className="text-silt">Yes</span>
          </L>
        )}
      </>
    );

  return (
    <div className="overflow-x-auto px-4 py-4 font-mono text-[12.5px] leading-5 text-silt select-text [text-shadow:0_0_6px_rgb(205_211_204/0.18)] sm:px-5 sm:text-[13px] sm:leading-[21px]">
      <div className="min-h-[360px] sm:min-h-[651px]">
        <L>
          <span className="text-silt">$ </span>
          <span className="text-mist">
            {typing ? command.slice(0, chars) : command}
          </span>
          {typing && (
            <span
              aria-hidden
              className="ml-px inline-block h-[1.1em] w-[0.6em] translate-y-[0.2em] bg-sodium"
            />
          )}
        </L>

        {t >= at.intro && (
          <L>
            <Pipe kind="start" />
            {"  "}
            <span className="bg-verdigris text-tar"> sewer </span>{" "}
            <span className="text-silt">v{version}</span>
          </L>
        )}

        {confirm(at.ask0, at.ans0, "Add a Supabase database?")}
        {confirm(at.ask1, at.ans1, "Install dependencies with npm?")}
        {confirm(at.ask2, at.ans2, "Set up a git repo?")}

        {t >= at.copy && (
          <>
            <L>{bar}</L>
            {t < at.created ? (
              <L>
                <G className="text-sodium">{SPINNER[frame % 4]}</G>
                {"  "}
                <span className="text-mist">Copying files{dots}</span>
              </L>
            ) : (
              <L>
                {done}
                {"  "}
                <span className="text-mist">
                  Created <b className="font-bold">{name}</b>
                </span>
              </L>
            )}
          </>
        )}

        {t >= at.install && (
          <>
            <L>{bar}</L>
            <L>
              {done}
              {"  "}
              <span className="text-mist">Installing with npm</span>
            </L>
            {NPM_OUTPUT.map(
              (line, i) => t >= at.npm + i * 60 && <L key={i}>{line}</L>,
            )}
          </>
        )}

        {t >= at.git && (
          <>
            <L>{bar}</L>
            <L>
              {done}
              {"  "}
              <span className="text-mist">Git repo ready</span>
            </L>
          </>
        )}

        {t >= at.next && (
          <>
            <L>{bar}</L>
            {/* box is drawn with borders, the glyphs never lined up */}
            <div className="relative">
              <span
                aria-hidden
                className="pointer-events-none absolute top-[calc(0.5lh-0.5px)] bottom-[calc(0.5lh-0.5px)] left-[calc(0.5ch-0.5px)] border border-dim"
                style={{ width: `calc(${inner + 1}ch + 1px)` }}
              />
              <L>
                <G className="relative bg-[#080b0c] text-verdigris">◇</G>
                <span className="relative inline-block bg-[#080b0c] text-mist">
                  {"  Next "}
                </span>
              </L>
              <L />
              {steps.map((s) => (
                <L key={s}>
                  {"   "}
                  <span className="text-verdigris">{s}</span>
                </L>
              ))}
              <L />
              <L />
            </div>
          </>
        )}

        {t >= at.outro && (
          <>
            <L>{bar}</L>
            <L>
              <Pipe kind="end" />
              {"  "}
              <span className="text-mist">Scene is in </span>
              <button
                type="button"
                onClick={onScene}
                className="rounded-[2px] text-mist underline decoration-silt underline-offset-[3px] transition-colors duration-[120ms] hover:text-sodium hover:decoration-sodium"
              >
                {SCENE}
              </button>
            </L>
          </>
        )}
      </div>
    </div>
  );
}

// Chivo Mono has no box drawing glyphs, so pin each one to a 1ch cell
// and pick the fallback ourselves
function G({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span className={`inline-flex w-[1ch] justify-center ${className}`}>
      <span className="[font-family:ui-monospace,Consolas,monospace]">
        {children}
      </span>
    </span>
  );
}

// Gutter lines are drawn, glyph bars leave gaps between rows
function Pipe({
  kind = "bar",
  className = "bg-dim",
}: {
  kind?: "bar" | "start" | "end";
  className?: string;
}) {
  const v =
    kind === "start"
      ? "top-[calc(50%-0.5px)] bottom-0"
      : kind === "end"
        ? "top-0 h-[calc(50%+0.5px)]"
        : "inset-y-0";
  return (
    <span
      aria-hidden
      className="relative inline-block h-[1lh] w-[1ch] align-top"
    >
      <span
        className={`absolute left-[calc(50%-0.5px)] w-px ${v} ${className}`}
      />
      {kind !== "bar" && (
        <span
          className={`absolute top-[calc(50%-0.5px)] right-0 left-[calc(50%-0.5px)] h-px ${className}`}
        />
      )}
    </span>
  );
}

function L({ children }: { children?: ReactNode }) {
  return <div className="min-h-[1lh] whitespace-pre">{children}</div>;
}

// Per row: depth, last in its folder or not, and which parent rails run past it
type Row = Line & {
  depth: number;
  last: boolean;
  rails: boolean[];
  kids: number;
};

function layout(lines: Line[]): Row[] {
  const depths = lines.map((l) => l.path.split("/").length - 1);
  const lastAt: boolean[] = [];
  return lines.map((l, i) => {
    const depth = depths[i];
    let last = true;
    for (let j = i + 1; j < lines.length; j++) {
      if (depths[j] < depth) break;
      if (depths[j] === depth) {
        last = false;
        break;
      }
    }
    lastAt[depth] = last;
    const kids = lines.filter(
      (o) => !o.dir && o.path.startsWith(`${l.path}/`),
    ).length;
    return { ...l, depth, last, rails: lastAt.slice(0, depth).map((x) => !x), kids };
  });
}

const RAIL = "bg-[#4a565a]";

// Connectors are drawn per row so they always meet, at any font size
function Guides({ rails, last }: { rails: boolean[]; last: boolean }) {
  return (
    <>
      {rails.map((on, k) => (
        <span key={k} aria-hidden className="relative w-(--w) shrink-0">
          {on && (
            <span
              className={`absolute inset-y-0 left-[calc(50%-1px)] w-0.5 ${RAIL}`}
            />
          )}
        </span>
      ))}
      <span aria-hidden className="relative w-(--w) shrink-0">
        <span
          className={`absolute top-0 left-[calc(50%-1px)] w-0.5 ${RAIL} ${last ? "h-[calc(50%+1px)]" : "bottom-0"}`}
        />
        <span
          className={`absolute top-[calc(50%-1px)] right-[calc((14px-var(--w))/2-2px)] left-[calc(50%-1px)] h-0.5 ${RAIL}`}
        />
      </span>
    </>
  );
}

// Icon cell, open folders drop a rail down to their first child
function Slot({
  dir,
  open,
  stem,
  lit,
}: {
  dir: boolean;
  open?: boolean;
  stem?: boolean;
  lit?: boolean;
}) {
  return (
    <span
      aria-hidden
      className="relative z-[1] grid w-(--w) shrink-0 place-items-center"
    >
      {stem && (
        <span
          className={`absolute top-[calc(50%+4px)] bottom-0 left-[calc(50%-1px)] w-0.5 ${RAIL}`}
        />
      )}
      <PixelIcon
        name={dir ? (open ? "folderOpen" : "folder") : "file"}
        className={`relative size-3.5 ${lit ? "text-sodium" : dir ? "text-[#c9a46a]" : "text-silt"}`}
      />
    </span>
  );
}

function Tree({
  lines,
  notes,
  name,
  shown,
  active,
  setActive,
  closed,
  setClosed,
}: {
  lines: Line[];
  notes: Record<string, Note>;
  name: string;
  shown: number;
  active: string;
  setActive: (path: string) => void;
  closed: Set<string>;
  setClosed: (c: Set<string>) => void;
}) {
  const [preview, setPreview] = useState<string | null>(null);
  const rows = layout(lines);
  const total = lines.filter((l) => !l.dir).length;
  const files = lines
    .slice(0, Math.max(0, shown - 1))
    .filter((l) => !l.dir).length;
  const showing = preview && notes[preview] ? preview : active;
  const note = notes[showing];
  const noteDir = lines.find((l) => l.path === showing)?.dir ?? false;
  const hidden = (path: string) =>
    [...closed].some((p) => path.startsWith(`${p}/`));

  const toggle = (path: string) => {
    const next = new Set(closed);
    if (next.has(path)) next.delete(path);
    else next.add(path);
    setClosed(next);
  };

  return (
    <div className="bevel relative min-w-0">
      <div className="sticky top-14 z-10 bg-[#101517]">
        <PanelBar
          icon="folderOpen"
          title="Template"
          sub={`${name}/`}
          right={
            <span className="well px-2 py-1 font-mono text-[11.5px] leading-none text-sodium tabular-nums">
              <span className="glow inline-block min-w-[2ch] text-right">{files}</span>
              <span className="text-silt"> / {total} files</span>
            </span>
          }
        />
        {/* item description box, fixed height so hover never moves the rows */}
        <div className="border-b border-[#070909] p-2.5 shadow-[0_1px_0_#222a2e] sm:p-3">
          <div
            id="file-note"
            className="flex min-h-[112px] gap-3 border border-[#2c3538] bg-[linear-gradient(180deg,#12191c,#0c1113)] p-3 shadow-[inset_1px_1px_0_rgb(205_211_204/0.06)] sm:min-h-[92px] sm:gap-4"
          >
            <span
              aria-hidden
              className="well grid size-12 shrink-0 place-items-center sm:size-14"
            >
              <PixelIcon
                name={noteDir ? "folderOpen" : "file"}
                className={`size-6 sm:size-7 ${showing === active ? "glow text-sodium" : "text-verdigris"}`}
              />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <span className="min-w-0 truncate font-mono text-xs leading-5 text-mist">
                  {showing}
                  {noteDir && "/"}
                </span>
                {note && (
                  <Tag tone={showing === active ? "sodium" : "verdigris"}>
                    {note.tag}
                  </Tag>
                )}
              </div>
              <p className="mt-1.5 text-sm leading-[22px] text-mist">
                {note?.text}
              </p>
            </div>
          </div>
        </div>
      </div>

      <ul
        className="overflow-x-auto py-2.5 pr-2 font-mono text-[12.5px] [--w:18px] sm:py-3 sm:text-[13px] sm:[--w:20px]"
        aria-label="Template files"
        onMouseLeave={() => setPreview(null)}
      >
        <li
          className={`flex h-7 items-stretch transition-opacity duration-300 ${shown > 0 ? "" : "opacity-30"}`}
        >
          <span aria-hidden className="w-6 shrink-0" />
          <Slot dir open stem />
          <span className="flex items-center pl-1.5 text-mist">{name}/</span>
        </li>
        {rows.map((row, i) => {
          if (hidden(row.path)) return null;
          const n = notes[row.path];
          const on = row.path === active;
          const open = row.dir && !closed.has(row.path);
          const dim = i + 1 >= shown ? "opacity-30" : "";
          const slot = (
            <Slot
              dir={row.dir}
              open={open}
              stem={open && row.kids > 0}
              lit={on}
            />
          );
          const label = (
            <span
              className={`flex shrink-0 items-center pl-1.5 whitespace-pre ${
                on ? "text-sodium" : row.dir ? "text-mist" : "text-silt"
              }`}
            >
              {row.name}
              {row.dir && "/"}
            </span>
          );
          const count = row.dir && !open && (
            <span className="ml-2 flex items-center text-[11px] text-dim">
              +{row.kids}
            </span>
          );
          const tag = n && (
            <span
              className={`ml-auto min-w-0 truncate pl-4 text-right text-xs leading-7 ${on ? "text-mist" : "text-silt"}`}
            >
              {n.tag}
            </span>
          );
          const pick = (inner: ReactNode) => (
            <button
              id={`file:${row.path}`}
              type="button"
              aria-pressed={on}
              aria-describedby={on ? "file-note" : undefined}
              onClick={() => setActive(row.path)}
              onFocus={() => setActive(row.path)}
              onMouseEnter={() => setPreview(row.path)}
              className="flex min-w-0 flex-1 items-stretch text-left focus-visible:outline-offset-[-2px]"
            >
              {inner}
            </button>
          );
          const fold = (inner: ReactNode, label?: string) => (
            <button
              type="button"
              aria-expanded={open}
              aria-label={label}
              title={open ? "Collapse" : "Expand"}
              onClick={() => toggle(row.path)}
              className="flex shrink-0 items-stretch text-left focus-visible:outline-offset-[-2px] [&:hover_svg]:text-sodium"
            >
              {inner}
            </button>
          );

          let body: ReactNode;
          if (row.dir && n) {
            body = (
              <>
                {fold(slot, `${row.name}/`)}
                {pick(
                  <>
                    {label}
                    {count}
                    {tag}
                  </>,
                )}
              </>
            );
          } else if (row.dir) {
            body = fold(
              <>
                {slot}
                {label}
                {count}
              </>,
            );
          } else if (n) {
            body = pick(
              <>
                {slot}
                {label}
                {tag}
              </>,
            );
          } else {
            body = (
              <>
                {slot}
                {label}
              </>
            );
          }

          return (
            <li
              key={row.path}
              className={`relative flex h-7 items-stretch transition-[opacity,background-color] duration-300 ${dim} ${
                on
                  ? "bg-[linear-gradient(90deg,rgb(242_163_58/0.18),rgb(242_163_58/0.05)_70%,transparent)] shadow-[inset_0_1px_0_rgb(242_163_58/0.3),inset_0_-1px_0_rgb(242_163_58/0.3)]"
                  : n
                    ? "hover:bg-[#161d20]"
                    : ""
              }`}
            >
              <span
                aria-hidden
                className="grid w-6 shrink-0 place-items-center text-sodium"
              >
                {on && <PixelIcon name="arrow" className="glow size-3" />}
              </span>
              <Guides rails={row.rails} last={row.last} />
              {body}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Scripts({ scripts }: { scripts: Script[] }) {
  return (
    <Panel icon="lever" title="Scripts" sub="package.json" rivets>
      <ul className="grid gap-px bg-[#070909] lg:grid-cols-2">
        {scripts.map((s, i) => (
          <li
            key={s.name}
            className="group grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2 bg-[#101517] px-3 py-3.5 transition-colors duration-[120ms] hover:bg-[#141b1e] sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:gap-x-4 sm:px-5 sm:py-4"
          >
            <kbd
              aria-hidden
              className="grid size-9 place-items-center self-start border border-[#070909] bg-[linear-gradient(180deg,#2a3337,#171d20)] font-display text-base leading-none font-extrabold text-mist shadow-[inset_1px_1px_0_rgb(205_211_204/0.14),inset_-1px_-1px_0_rgb(0_0_0/0.5),0_3px_0_#070909] transition-colors duration-[120ms] group-focus-within:text-sodium group-hover:text-sodium sm:row-span-2 sm:self-center"
            >
              {i + 1}
            </kbd>
            <span className="text-sm leading-5 font-medium text-mist">
              {s.what}
            </span>
            <div className="well col-start-2 flex w-fit max-w-full min-w-0 items-center gap-1 py-0.5 pr-0.5 pl-3 sm:col-start-3 sm:row-span-2 sm:row-start-1 sm:justify-self-end">
              <code className="font-mono text-[13px] leading-5 break-all">
                <span className="text-dim select-none">$ </span>
                <span className="text-mist">npm run </span>
                <span className="text-sodium">{s.name}</span>
              </code>
              <CopyButton text={`npm run ${s.name}`} />
            </div>
            <span className="col-start-2 flex min-w-0 items-center gap-1.5 font-mono text-xs leading-5 text-silt sm:row-start-2">
              <span className="text-dim">runs</span>
              <span className="min-w-0 break-all">{s.runs}</span>
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
