import type { ReactNode } from "react";
import { Manual, type Chapter } from "@/components/docs/Manual";
import { ModelTools } from "@/components/ModelTools";
import { Cmd, Code, Fill, Inline as C } from "@/components/docs/parts";
import { tokenize } from "@/lib/highlight";
import { README } from "./links";
import { Section } from "./Section";

const sceneCode = `"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Mesh } from "three";

export function Room() {
  const box = useRef<Mesh>(null);

  // Runs every frame
  useFrame((_, delta) => {
    if (box.current) box.current.rotation.y += delta;
  });

  return (
    <>
      <ambientLight intensity={0.2} />
      <pointLight position={[2, 3, 2]} intensity={20} />
      <mesh ref={box}>
        <boxGeometry />
        <meshStandardMaterial color="#8c9196" />
      </mesh>
    </>
  );
}
`;

const pageCode = `<Stage>
  <Room />
</Stage>
<Title />
`;

const soundCode = `import { play, sound } from "@/lib/audio";

// One shot
play("/sfx/door.mp3");

// Loop that fades in
const drip = sound("/sfx/drip.ogg", { loop: true, volume: 0 });
const id = drip.play();
drip.fade(0, 0.5, 2000, id);
`;

const modelCode = `"use client";

import { useGLTF } from "@react-three/drei";

export function Door() {
  const { scene } = useGLTF("/models/door.glb");
  return <primitive object={scene} />;
}
`;

const electronCode = `import { app, BrowserWindow } from "electron";
import serve from "electron-serve";

// Serves out/ so the /_next paths still resolve
const loadURL = serve({ directory: "out" });

app.whenReady().then(async () => {
  const win = new BrowserWindow({ width: 1280, height: 720, autoHideMenuBar: true });
  await loadURL(win);
});

app.on("window-all-closed", () => app.quit());
`;

const envCode = `NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
`;

function H({ children }: { children: ReactNode }) {
  return (
    <h3 className="flex items-center gap-3 pt-3 text-[15px] font-semibold text-mist first:pt-0">
      {children}
      <span aria-hidden className="h-px flex-1 border-t border-dashed border-seam" />
    </h3>
  );
}

// Label and value rows, like a settings screen
// short keys stay side by side on phones too
function Rows({ rows, short = false }: { rows: [ReactNode, ReactNode][]; short?: boolean }) {
  return (
    <dl className="divide-y divide-dashed divide-seam border-y border-seam">
      {rows.map(([k, v], i) => (
        <div
          key={i}
          className={`grid gap-y-0.5 py-2 ${short ? "grid-cols-[7rem_minmax(0,1fr)] gap-x-4 sm:grid-cols-[13rem_minmax(0,1fr)] sm:gap-x-5" : "gap-x-5 sm:grid-cols-[13rem_minmax(0,1fr)]"}`}
        >
          <dt className="font-mono text-[13px] text-mist">{k}</dt>
          <dd className="text-[14.5px] text-silt">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

// Numbered steps with a lit counter
function Steps({ steps }: { steps: ReactNode[] }) {
  return (
    <ol className="space-y-3">
      {steps.map((step, i) => (
        <li key={i} className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-3">
          <span
            aria-hidden
            className="well grid size-7 place-items-center font-mono text-[12px] text-sodium glow tabular-nums"
          >
            {i + 1}
          </span>
          <div className="min-w-0 space-y-2.5 pt-0.5">{step}</div>
        </li>
      ))}
    </ol>
  );
}

function Script({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="grid items-center gap-x-5 gap-y-1.5 sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]">
      <Cmd lines={[`{run} ${name}`]} />
      <p className="text-[14.5px] text-silt">{children}</p>
    </div>
  );
}

function Fix({ error, children }: { error: string; children: ReactNode }) {
  return (
    <div className="space-y-2.5 border-l-2 border-sodium/50 pl-4">
      <p className="font-mono text-[13px] text-sodium">{error}</p>
      {children}
    </div>
  );
}

export async function Docs() {
  const [scene, page, sound, model, env, electron] = await Promise.all([
    tokenize(sceneCode, "tsx"),
    tokenize(pageCode, "tsx"),
    tokenize(soundCode, "tsx"),
    tokenize(modelCode, "tsx"),
    tokenize(envCode, "bash"),
    tokenize(electronCode, "tsx"),
  ]);

  const chapters: Chapter[] = [
    {
      id: "install",
      title: "Install",
      icon: "computer",
      body: (
        <>
          <H>Needs</H>
          <Rows
            short
            rows={[
              ["Node.js", "20.9 or newer"],
              ["Package manager", "npm, pnpm, yarn or bun"],
              ["Git", "Optional. Used to set up the repo."],
            ]}
          />
          <H>Create a project</H>
          <Cmd lines={["{create} {name}"]} />
          <p>Leave out the name and it asks for one. Then it asks:</p>
          <ul className="well space-y-1 px-3.5 py-2.5 font-mono text-[13px] text-mist">
            <li>
              <span className="mr-2 text-verdigris">◇</span>Add a Supabase database?
            </li>
            <li>
              <span className="mr-2 text-verdigris">◇</span>
              <Fill text="Install dependencies with {pm}?" />
            </li>
            <li>
              <span className="mr-2 text-verdigris">◇</span>Set up a git repo?
            </li>
          </ul>
          <p>
            Git makes a first commit on <C>main</C>. The folder has to be empty. A <C>.git</C> folder or a{" "}
            <C>LICENSE</C> can stay.
          </p>
          <H>Options</H>
          <Rows
            short
            rows={[
              ["-y, --yes", "Skip the questions and use the defaults"],
              ["--no-db", "Leave out Supabase and the scores example"],
              ["--no-install", "Don't install dependencies"],
              ["--no-git", "Don't set up a git repo"],
            ]}
          />
          <Cmd lines={["{create} {name} {--}--yes"]} />
          <p className="text-[14px] text-silt">
            npm needs <C>--</C> before options. pnpm, yarn and bun don&apos;t.
          </p>
        </>
      ),
    },
    {
      id: "run",
      title: "Run it",
      icon: "play",
      body: (
        <>
          <Cmd lines={["cd {name}", "{run} dev"]} />
          <p>
            Open <C>http://localhost:3000</C>. The starter scene is <C>src/scenes/Intro.tsx</C>. Save a file and the
            page updates.
          </p>
          <p>If you skipped the install, run this first:</p>
          <Cmd lines={["{pm} install"]} />
        </>
      ),
    },
    {
      id: "scripts",
      title: "Scripts",
      icon: "terminal",
      body: (
        <div className="space-y-3">
          <Script name="dev">Dev server with hot reload</Script>
          <Script name="build">Production build</Script>
          <Script name="start">Serves the build. Run build first.</Script>
          <Script name="lint">ESLint</Script>
          <Script name="typecheck">TypeScript check. Writes no files.</Script>
          <Script name="models">
            Compresses <C>models/</C> into <C>public/models/</C>
          </Script>
        </div>
      ),
    },
    {
      id: "layout",
      title: "Layout",
      icon: "folderOpen",
      body: (
        <Rows
          rows={[
            ["src/scenes/", "Scenes. Each one goes inside <Stage>."],
            ["src/components/stage/", "The canvas, camera and post effects"],
            ["src/components/hud/", "Menus and text over the canvas. Plain HTML and Tailwind."],
            ["src/lib/audio.ts", "Load and play sounds"],
            ["src/lib/supabase/", "Database clients for browser, server and proxy"],
            ["src/lib/scores.ts", "Leaderboard server actions"],
            ["public/", "Sounds and images. /sfx/door.mp3 is public/sfx/door.mp3."],
            ["models/", "Raw .glb files from Blender. Not served."],
            ["public/models/", "Compressed models the game loads"],
            ["supabase/migrations/", "Database schema as SQL"],
          ]}
        />
      ),
    },
    {
      id: "scenes",
      title: "Add a scene",
      icon: "clapper",
      body: (
        <Steps
          steps={[
            <>
              <p>
                Make a file in <C>src/scenes/</C>. A scene is a component with lights and meshes.
              </p>
              <Code path="src/scenes/Room.tsx" code={sceneCode} lines={scene} />
            </>,
            <>
              <p>
                Put it inside <C>{"<Stage>"}</C> in <C>src/app/page.tsx</C>. HUD parts like <C>{"<Title />"}</C> go next
                to the stage, not in it.
              </p>
              <Code path="src/app/page.tsx" code={pageCode} lines={page} />
            </>,
            <p key="fx">
              <C>{"<Stage effects={false}>"}</C> turns off bloom, grain and vignette.
            </p>,
          ]}
        />
      ),
    },
    {
      id: "sound",
      title: "Add sound",
      icon: "speaker",
      body: (
        <Steps
          steps={[
            <p key="files">
              Put audio files in <C>public/</C>, for example <C>public/sfx/door.mp3</C>.
            </p>,
            <>
              <p>
                Play them with the helpers in <C>src/lib/audio.ts</C>. Use them in client components, in a click handler
                or an effect.
              </p>
              <Code path="any client component" code={soundCode} lines={sound} />
            </>,
            <p key="unlock">
              <C>sound()</C> loads a file once and reuses it. Browsers block audio until the first click or key press.
            </p>,
          ]}
        />
      ),
    },
    {
      id: "models",
      title: "Add a model",
      icon: "cube",
      body: (
        <>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <p>Create 3D models in 3DSewer or Blender.</p>
            <ModelTools className="flex flex-wrap gap-2" />
          </div>
          <Steps
            steps={[
              <p key="export">
                Export a <C>.glb</C> or <C>.gltf</C> from 3DSewer or Blender into <C>models/</C>.
              </p>,
              <>
                <p>
                  Compress it. Meshes get meshopt and textures turn into WebP. The result lands in <C>public/models/</C>
                  .
                </p>
                <Cmd lines={["{run} models"]} />
              </>,
              <>
                <p>Load it with useGLTF.</p>
                <Code path="src/scenes/Door.tsx" code={modelCode} lines={model} />
              </>,
            ]}
          />
        </>
      ),
    },
    {
      id: "database",
      title: "Database",
      icon: "db",
      body: (
        <>
          <p>
            Supabase is optional. Without keys the game still runs and <C>topScores()</C> returns an empty list.
          </p>
          <Steps
            steps={[
              <p key="project">
                Make a project at{" "}
                <a
                  href="https://supabase.com"
                  className="text-mist underline decoration-seam underline-offset-4 hover:text-sodium"
                >
                  supabase.com
                </a>
                .
              </p>,
              <>
                <p>
                  Copy <C>.env.example</C> to <C>.env.local</C>. Fill in both values from Project Settings &gt; API Keys
                  in the Supabase dashboard.
                </p>
                <Cmd lines={["cp .env.example .env.local"]} />
                <Code path=".env.local" code={envCode} lines={env} />
              </>,
              <>
                <p>Push the schema. It adds a scores table.</p>
                <Cmd lines={["npx supabase login", "npx supabase init", "npx supabase link", "npx supabase db push"]} />
              </>,
            ]}
          />
          <p>
            Anyone can read scores. Signed-in players can add their own. <C>topScores()</C> and <C>saveScore()</C> in{" "}
            <C>src/lib/scores.ts</C> do the reads and writes.
          </p>
        </>
      ),
    },
    {
      id: "deploy",
      title: "Deploy",
      icon: "cloud",
      body: (
        <Steps
          steps={[
            <>
              <p>Make an empty repo on GitHub and push to it.</p>
              <Cmd lines={["git remote add origin <your-repo-url>", "git push -u origin main"]} />
            </>,
            <p key="import">
              Import the repo on{" "}
              <a
                href="https://vercel.com/new"
                className="text-mist underline decoration-seam underline-offset-4 hover:text-sodium"
              >
                Vercel
              </a>
              . No config files needed.
            </p>,
            <p key="env">
              If you use the database, add <C>NEXT_PUBLIC_SUPABASE_URL</C> and{" "}
              <C>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</C> in the Vercel project settings. Every push deploys.
            </p>,
          ]}
        />
      ),
    },
    {
      id: "steam",
      title: "Ship to Steam",
      icon: "gamepad",
      body: (
        <Steps
          steps={[
            <p key="export">
              Build a static copy. Add <C>output: &quot;export&quot;</C> to <C>next.config.ts</C> and the build lands in{" "}
              <C>out/</C>. The proxy and server actions don&apos;t run in a static build, so delete <C>src/proxy.ts</C>{" "}
              and call Supabase from the client.
            </p>,
            <>
              <p>
                Wrap it in Electron. Set <C>&quot;main&quot;: &quot;electron/main.mjs&quot;</C> in <C>package.json</C>.
              </p>
              <Cmd lines={["{pm} add -D electron electron-builder electron-serve"]} />
              <Code path="electron/main.mjs" code={electronCode} lines={electron} />
            </>,
            <>
              <p>
                Pack it. You get a game folder in <C>dist/win-unpacked/</C>. For Steam Deck, run it with{" "}
                <C>--linux dir</C> on Linux.
              </p>
              <Cmd lines={["{run} build", "npx electron-builder --win dir"]} />
            </>,
            <p key="steam">
              Sign up on{" "}
              <a
                href="https://partner.steamgames.com"
                target="_blank"
                rel="noopener"
                className="text-mist underline decoration-seam underline-offset-4 hover:text-sodium"
              >
                <svg aria-hidden viewBox="0 0 24 24" className="mr-1.5 inline size-4 -translate-y-px fill-current">
                  <path d="M11.979 0C5.678 0 .511 4.86.022 11.037l6.432 2.658c.545-.371 1.203-.59 1.912-.59.063 0 .125.004.188.006l2.861-4.142V8.91c0-2.495 2.028-4.524 4.524-4.524 2.494 0 4.524 2.031 4.524 4.527s-2.03 4.525-4.524 4.525h-.105l-4.076 2.911c0 .052.004.105.004.159 0 1.875-1.515 3.396-3.39 3.396-1.635 0-3.016-1.173-3.331-2.727L.436 15.27C1.862 20.307 6.486 24 11.979 24c6.627 0 11.999-5.373 11.999-12S18.605 0 11.979 0zM7.54 18.21l-1.473-.61c.262.543.714.999 1.314 1.25 1.297.539 2.793-.076 3.332-1.375.263-.63.264-1.319.005-1.949s-.75-1.121-1.377-1.383c-.624-.26-1.29-.249-1.878-.03l1.523.63c.956.4 1.409 1.5 1.009 2.455-.397.957-1.497 1.41-2.454 1.012H7.54zm11.415-9.303c0-1.662-1.353-3.015-3.015-3.015-1.665 0-3.015 1.353-3.015 3.015 0 1.665 1.35 3.015 3.015 3.015 1.663 0 3.015-1.35 3.015-3.015zm-5.273-.005c0-1.252 1.013-2.266 2.265-2.266 1.249 0 2.266 1.014 2.266 2.266 0 1.251-1.017 2.265-2.266 2.265-1.253 0-2.265-1.014-2.265-2.265z" />
                </svg>
                Steamworks
              </a>{" "}
              and pay the app fee. Upload the folder with SteamCMD. Add <C>steamworks.js</C> for achievements and the
              overlay.
            </p>,
          ]}
        />
      ),
    },
    {
      id: "help",
      title: "Troubleshooting",
      icon: "bug",
      body: (
        <div className="space-y-6">
          <Fix error="Options like --yes are ignored">
            <p>
              With npm, put <C>--</C> before them.
            </p>
            <Cmd lines={["npm create sewer@latest {name} -- --yes"]} />
          </Fix>
          <Fix error="Git repo ready, nothing committed yet">
            <p>Git needs your name and email. Set them, then commit.</p>
            <Cmd
              lines={[
                'git config --global user.name "Your Name"',
                'git config --global user.email "you@example.com"',
                "git add -A",
                'git commit -m "Initial commit"',
              ]}
            />
          </Fix>
          <Fix error="glTF Transform isn't installed">
            <p>Dependencies are missing. Install them, then run models again.</p>
            <Cmd lines={["{pm} install"]} />
          </Fix>
        </div>
      ),
    },
  ];

  return (
    <Section id="docs" title="Docs" icon="book">
      <Manual chapters={chapters} readme={README} />
    </Section>
  );
}
