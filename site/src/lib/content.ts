import "server-only";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Example, Fold, Knob, Token } from "@/components/examples/types";
import { tokenize } from "./highlight";

const root = process.cwd();
const template = join(root, "..", "packages", "create-sewer", "template");
const read = (...parts: string[]) => readFileSync(join(...parts), "utf8");

export function cliVersion(): string {
  return JSON.parse(read(root, "..", "packages", "create-sewer", "package.json")).version;
}

const sound = `"use client";

import { play, sound } from "@/lib/audio";
import { useEffect } from "react";

export function Drain() {
  useEffect(() => {
    const zombies = sound("/sfx/zombies.ogg", { loop: true, volume: 0 });
    const id = zombies.play();
    zombies.fade(0, 0.5, 2000, id);
    return () => {
      zombies.stop(id);
    };
  }, []);

  return <button onClick={() => play("/sfx/gunshot.ogg")}>Fire</button>;
}
`;

const model = `"use client";

import { useGLTF } from "@react-three/drei";

// models/door.glb  ->  npm run models  ->  public/models/door.glb
export function Door() {
  const { scene } = useGLTF("/models/door.glb");
  return <primitive object={scene} position={[0, 0, -4]} />;
}

useGLTF.preload("/models/door.glb");
`;

const leaderboard = `import { topScores } from "@/lib/scores";

export default async function Leaderboard() {
  const scores = await topScores();
  if (scores.length === 0) return <p>No scores yet.</p>;

  return (
    <ol className="space-y-1 font-mono">
      {scores.map((score, i) => (
        <li key={score.id} className="flex gap-6">
          <span>{i + 1}</span>
          <span className="flex-1">{score.value}</span>
          <time>{score.created_at.slice(0, 10)}</time>
        </li>
      ))}
    </ol>
  );
}
`;

type Spec = Omit<Example, "lines" | "marks" | "knobs" | "folds"> & {
  lang?: "tsx" | "sql";
  // Mark name to bits of code that find its lines
  marks?: Record<string, string[]>;
  knobs?: Omit<Knob, "value" | "line" | "token">[];
};

function linesWith(code: string, needles: string[]) {
  return code
    .trimEnd()
    .split("\n")
    .flatMap((text, i) => (needles.some((n) => text.includes(n)) ? [i] : []));
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

// Fold "use client", imports and types so the first visible line is the component
function headFold(rows: string[]): Fold | null {
  let depth = 0;
  let end = -1;
  let imports = 0;
  let types = 0;
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i].trim();
    const braces = (row.match(/\{/g)?.length ?? 0) - (row.match(/\}/g)?.length ?? 0);
    if (depth > 0) {
      depth += braces;
    } else if (row.startsWith("import ")) {
      imports++;
    } else if (/^(export )?type /.test(row)) {
      types++;
      depth += braces;
    } else if (row !== "" && row !== '"use client";') {
      break;
    }
    end = i;
  }
  if (imports + types === 0) return null;
  const label = [imports && plural(imports, "import"), types && plural(types, "type")].filter(Boolean).join(", ");
  return { start: 0, end, label, auto: false };
}

// For SQL, keep the table and fold the rest
function tailFold(rows: string[]): Fold | null {
  const close = rows.findIndex((row) => row.trim() === ");");
  if (close < 0 || close >= rows.length - 2) return null;
  return { start: close + 1, end: rows.length - 1, label: `${rows.length - close - 1} more lines: indexes, grants and policies`, auto: true };
}

// Give the literal at `offset` its own token and return its index
function isolate(tokens: Token[], offset: number, text: string) {
  let at = 0;
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    const end = at + token.text.length;
    if (offset >= at && offset + text.length <= end) {
      const parts = [token.text.slice(0, offset - at), text, token.text.slice(offset - at + text.length)];
      const pieces = parts.map((part) => ({ ...token, text: part }));
      tokens.splice(i, 1, ...pieces.filter((p, j) => j === 1 || p.text));
      return pieces[0].text ? i + 1 : i;
    }
    at = end;
  }
  throw new Error(`Could not find ${text} in line`);
}

export async function examples(): Promise<Example[]> {
  const migration = readdirSync(join(template, "supabase", "migrations")).find((f) => f.endsWith(".sql"))!;

  const list: Spec[] = [
    {
      id: "scene",
      label: "Scene",
      path: "src/scenes/Lantern.tsx",
      note: "The scene is built from React components. useFrame runs every frame to swing the lamp. Drag the sliders to edit the code.",
      tip: "Draw repeated things like pipes or rocks with one instancedMesh. Use drei's <Detailed> to swap in simpler models far away. Change values through refs in useFrame, not React state.",
      docs: { label: "useFrame docs", href: "https://r3f.docs.pmnd.rs/api/hooks#useframe" },
      code: read(root, "src", "examples", "Lantern.tsx"),
      preview: "scene",
      knobs: [
        { name: "swing", min: 0, max: 0.5, step: 0.01 },
        { name: "flicker", min: 0, max: 1, step: 0.05 },
      ],
    },
    {
      id: "game",
      label: "Game",
      path: "src/scenes/Walker.tsx",
      note: "Hold W, A, S or D to walk the pack around. While a key is down, the pack moves a little every frame.",
      tip: "delta is the time since the last frame. Multiply by it so the pack walks at the same speed on fast and slow screens.",
      docs: { label: "KeyboardEvent.code docs", href: "https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/code" },
      code: read(root, "src", "examples", "Walker.tsx"),
      preview: "game",
      knobs: [{ name: "speed", min: 1, max: 5, step: 0.1 }],
      marks: {
        keys: ["KeyW", "KeyA", "KeyS", "KeyD", "held.current.add", "held.current.delete"],
        move: ["pack.position.x", "pack.position.z"],
      },
    },
    {
      id: "shots",
      label: "Camera",
      path: "src/scenes/Shots.tsx",
      note: "A cutscene is a list of shots. Each shot eases the camera from one point to another and then cuts to the next. The map shows where the camera is.",
      docs: { label: "lookAt docs", href: "https://threejs.org/docs/#api/en/core/Object3D.lookAt" },
      code: read(root, "src", "examples", "Shots.tsx"),
      preview: "shots",
      marks: {
        "shot-0": ['name: "wide"'],
        "shot-1": ['name: "lamp"'],
        "shot-2": ['name: "water"'],
        cut: ["onCut?.(index)"],
      },
    },
    {
      id: "subtitle",
      label: "Subtitles",
      path: "src/components/hud/Subtitle.tsx",
      note: "Subtitles are plain HTML laid over the 3D canvas. Longer lines stay up longer. wordsPerSecond sets the reading speed.",
      docs: { label: "AnimatePresence docs", href: "https://motion.dev/docs/react-animate-presence" },
      code: read(root, "src", "examples", "Subtitle.tsx"),
      preview: "subtitle",
      knobs: [{ name: "wordsPerSecond", min: 1.5, max: 5, step: 0.1 }],
      marks: {
        line: ["<motion.p", "{line.speaker}"],
      },
    },
    {
      id: "sound",
      label: "Sound",
      path: "src/components/Drain.tsx",
      note: "sound() loads a file once and reuses it. Here it loops a track and fades it in. play() is for one-off effects like a gunshot. The loop stops on unmount.",
      docs: { label: "Howler docs", href: "https://github.com/goldfire/howler.js#documentation" },
      code: sound,
      preview: "sound",
      marks: {
        start: ['sound("/sfx/zombies.ogg"', "zombies.play()", "zombies.fade("],
        stop: ["zombies.stop(id)"],
        fire: ['play("/sfx/gunshot.ogg")'],
      },
    },
    {
      id: "models",
      label: "Models",
      path: "src/scenes/Door.tsx",
      note: "Export a .glb from Blender into models/. Run npm run models to compress it into public/models/. Then useGLTF loads it into the scene.",
      docs: { label: "useGLTF docs", href: "https://drei.docs.pmnd.rs/loaders/gltf-use-gltf" },
      code: model,
      preview: "models",
      marks: {
        raw: ["// models/door.glb"],
        load: ['useGLTF("/models/door.glb")', "useGLTF.preload"],
        place: ["<primitive"],
      },
    },
    {
      id: "leaderboard",
      label: "Leaderboard",
      path: "src/app/leaderboard/page.tsx",
      note: "The leaderboard page runs on the server and reads the top 10 scores from Supabase. Until you add your keys, topScores() returns an empty list.",
      docs: { label: "Server Components docs", href: "https://nextjs.org/docs/app/getting-started/server-and-client-components" },
      code: leaderboard,
      preview: "leaderboard",
      marks: {
        fetch: ["await topScores()"],
        rows: ["scores.map(", "<li key", "{i + 1}", "{score.value}", "<time>"],
      },
    },
    {
      id: "schema",
      label: "Schema",
      path: `supabase/migrations/${migration}`,
      lang: "sql",
      note: "This is the migration that ships with the template. It makes the scores table and turns on Row Level Security. Anyone can read scores. Signed-in players can only add their own.",
      docs: { label: "Supabase RLS docs", href: "https://supabase.com/docs/guides/database/postgres/row-level-security" },
      code: read(template, "supabase", "migrations", migration),
      preview: "schema",
      marks: {
        table: ["create table", "id bigint", "user_id uuid", "value integer", "created_at timestamptz", ");"],
        read: ["grant select", '"Scores are public"', "for select", "using (true)"],
        insert: ["grant insert", '"Players add their own scores"', "for insert", "with check"],
        owner: ["default auth.uid()", "with check"],
        locked: ["revoke all", "grant all"],
      },
    },
  ];

  return Promise.all(
    list.map(async ({ lang = "tsx", marks = {}, knobs = [], ...example }) => {
      const lines = await tokenize(example.code, lang);
      const found: Record<string, number[]> = {};
      for (const [name, needles] of Object.entries(marks)) found[name] = linesWith(example.code, needles);

      // A knob's default is the number after `name = ` in the source
      const rows = example.code.trimEnd().split("\n");
      const placed = knobs.map((knob) => {
        const pattern = new RegExp(`\\b${knob.name} = ([\\d.]+)`);
        const line = rows.findIndex((row) => pattern.test(row));
        const match = rows[line].match(pattern)!;
        const offset = match.index! + match[0].length - match[1].length;
        const token = isolate(lines[line], offset, match[1]);
        const word = new RegExp(`\\b${knob.name}\\b`);
        found[knob.name] = rows.flatMap((row, i) => (word.test(row) ? [i] : []));
        return { ...knob, value: Number(match[1]), line, token };
      });

      const fold = lang === "sql" ? tailFold(rows) : headFold(rows);
      return { ...example, lines, marks: found, knobs: placed, folds: fold ? [fold] : [] };
    }),
  );
}

export type TreeLine = { prefix: string; name: string; dir: boolean; path: string };

// Template folder as tree lines
export function tree(): TreeLine[] {
  const lines: TreeLine[] = [];
  const skip = new Set(["node_modules", ".next", ".gitkeep"]);

  const walk = (dir: string, prefix: string, rel: string) => {
    const entries = readdirSync(dir, { withFileTypes: true })
      .filter((e) => !skip.has(e.name))
      .map((e) => ({ entry: e, name: e.name === "_gitignore" ? ".gitignore" : e.name }))
      .sort((a, b) => Number(b.entry.isDirectory()) - Number(a.entry.isDirectory()) || a.name.localeCompare(b.name));

    entries.forEach(({ entry, name }, i) => {
      const last = i === entries.length - 1;
      const path = rel ? `${rel}/${name}` : name;
      lines.push({ prefix: prefix + (last ? "└─ " : "├─ "), name, dir: entry.isDirectory(), path });
      if (entry.isDirectory()) walk(join(dir, entry.name), prefix + (last ? "   " : "│  "), path);
    });
  };

  walk(template, "", "");
  return lines;
}
