import { PanelBar } from "@/components/ui/Panel";
import { PixelIcon, type IconName } from "@/components/ui/PixelIcon";
import { installedVersions } from "@/lib/npm";
import { Section } from "./Section";

type Tool = { name: string; pkg?: string; note: string; href: string };

const stack: { group: string; icon: IconName; tools: Tool[] }[] = [
  {
    group: "3D",
    icon: "cube",
    tools: [
      {
        name: "Three.js",
        pkg: "three",
        note: "The 3D library. Renders with WebGL.",
        href: "https://threejs.org/docs/",
      },
      {
        name: "React Three Fiber",
        pkg: "@react-three/fiber",
        note: "Scenes as components. useFrame for anything that moves.",
        href: "https://r3f.docs.pmnd.rs",
      },
      {
        name: "Drei",
        pkg: "@react-three/drei",
        note: "Loaders, cameras, controls, text, environments.",
        href: "https://drei.docs.pmnd.rs",
      },
      {
        name: "Postprocessing",
        pkg: "@react-three/postprocessing",
        note: "Stage turns on bloom, grain and vignette.",
        href: "https://react-postprocessing.docs.pmnd.rs",
      },
    ],
  },
  {
    group: "Sound",
    icon: "speaker",
    tools: [
      {
        name: "Howler",
        pkg: "howler",
        note: "Music and sound effects.",
        href: "https://howlerjs.com",
      },
    ],
  },
  {
    group: "Interface",
    icon: "computer",
    tools: [
      {
        name: "Tailwind CSS",
        pkg: "tailwindcss",
        note: "Styles menus and HUDs that sit over the canvas.",
        href: "https://tailwindcss.com/docs",
      },
      {
        name: "Motion",
        pkg: "motion",
        note: "Fades and transitions for the UI.",
        href: "https://motion.dev/docs/react",
      },
    ],
  },
  {
    group: "Framework",
    icon: "frame",
    tools: [
      {
        name: "Next.js",
        pkg: "next",
        note: "App Router, React Compiler on. Server Actions talk to the database.",
        href: "https://nextjs.org/docs",
      },
      {
        name: "React",
        pkg: "react",
        note: "Hooks for game state, Suspense while assets load.",
        href: "https://react.dev",
      },
      {
        name: "TypeScript",
        pkg: "typescript",
        note: "Strict mode. @/* points at src/.",
        href: "https://www.typescriptlang.org/docs/",
      },
    ],
  },
  {
    group: "Data",
    icon: "db",
    tools: [
      {
        name: "Supabase",
        pkg: "@supabase/supabase-js",
        note: "Postgres and Auth for the leaderboard. Off until you add keys.",
        href: "https://supabase.com/docs",
      },
    ],
  },
  {
    group: "Assets",
    icon: "folder",
    tools: [
      {
        name: "glTF Transform",
        pkg: "@gltf-transform/cli",
        note: "Shrinks models and textures. Runs behind npm run models.",
        href: "https://gltf-transform.dev",
      },
    ],
  },
  {
    group: "Hosting",
    icon: "cloud",
    tools: [
      {
        name: "Vercel",
        note: "Import the repo and it deploys. No config files.",
        href: "https://vercel.com/docs",
      },
    ],
  },
];

export async function Stack() {
  const v = await installedVersions();
  const listed = new Set(stack.flatMap((g) => g.tools.map((t) => t.pkg)));
  const rest = Object.keys(v)
    .filter((name) => !listed.has(name))
    .sort();
  const tools = stack.flatMap(({ group, icon, tools }) => tools.map((tool) => ({ ...tool, group, icon })));

  return (
    <Section id="stack" title="Stack" icon="stack">
      <div className="bevel relative">
        <PanelBar
          icon="scroll"
          title="Manifest"
          sub="template/package.json"
          right={<span className="hidden pr-1 font-mono text-[11px] text-silt sm:inline">{Object.keys(v).length} packages</span>}
        />

        {/* cartridge rack, one per tool */}
        <ul className="stone grid grid-cols-1 gap-3 p-3 sm:grid-cols-2 sm:gap-4 sm:p-4 lg:grid-cols-3 xl:grid-cols-4">
          {tools.map((tool) => (
            <li key={tool.name} className="min-w-0 drop-shadow-[0_4px_0_#050606]">
              <a
                href={tool.href}
                className="group relative flex h-full flex-col bg-[linear-gradient(180deg,#262f33,#1a2023_55%,#141a1c)] shadow-[inset_0_0_0_1px_#070909,inset_2px_2px_0_rgb(205_211_204/0.1),inset_-2px_-2px_0_rgb(0_0_0/0.45)] [clip-path:polygon(0_0,calc(100%-14px)_0,100%_14px,100%_100%,0_100%)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sodium"
              >
                {/* label strip */}
                <span className="m-1.5 mb-0 flex items-center justify-between gap-3 border border-[#070909] bg-[#0a0d0e] py-1.5 pr-4 pl-2.5 shadow-[0_1px_0_rgb(205_211_204/0.06)]">
                  <span className="flex min-w-0 items-center gap-2 font-mono text-xs text-silt">
                    <PixelIcon name={tool.icon} className="size-3.5 shrink-0 text-sodium/80 transition-colors duration-[120ms] group-hover:text-sodium" />
                    <span className="truncate">{tool.group}</span>
                  </span>
                  {tool.pkg ? <Version value={v[tool.pkg] ?? "?"} /> : null}
                </span>
                <span className="flex flex-1 flex-col px-3 pt-3 pb-3.5">
                  <span className="font-title text-[23px] leading-7 font-bold tracking-[0.02em] text-mist transition-colors duration-[120ms] group-hover:text-sodium">
                    {tool.name}
                  </span>
                  <span className="font-mono text-xs leading-5 break-all text-silt">{tool.pkg ?? "vercel.com"}</span>
                  <span className="mt-2.5 text-[14px] leading-[22px] text-silt">{tool.note}</span>
                </span>
                {/* contacts along the bottom edge */}
                <span
                  aria-hidden
                  className="mx-3 mb-2 h-2 bg-[repeating-linear-gradient(90deg,#5c4a26_0_4px,transparent_4px_7px)] opacity-70 transition-opacity duration-[120ms] group-hover:opacity-100"
                />
              </a>
            </li>
          ))}

          {rest.length > 0 && (
            <li className="@container min-w-0 lg:col-span-2 xl:col-span-3">
              <details className="group well h-full">
                <summary className="flex h-full min-h-12 cursor-pointer list-none items-center justify-center gap-3 px-3.5 py-3 font-mono text-[13px] text-silt transition-colors duration-[120ms] group-open:h-auto group-open:justify-start hover:text-mist [&::-webkit-details-marker]:hidden">
                  <PixelIcon name="folder" className="size-4 text-sodium group-open:hidden" />
                  <PixelIcon name="folderOpen" className="hidden size-4 text-sodium group-open:block" />
                  {rest.length} more packages
                </summary>
                <ul className="grid grid-cols-1 gap-x-6 gap-y-1 border-t border-[#1a2124] px-3.5 py-3 @lg:grid-cols-2 @3xl:grid-cols-3">
                  {rest.map((name) => (
                    <li key={name} className="flex items-center justify-between gap-4 border-b border-dashed border-seam py-1.5">
                      <span className="truncate font-mono text-[13px] text-mist">{name}</span>
                      <Version value={v[name]} small />
                    </li>
                  ))}
                </ul>
              </details>
            </li>
          )}
        </ul>
      </div>
    </Section>
  );
}

// Lit readout chip, like a version on a cartridge label
function Version({ value, small = false }: { value: string; small?: boolean }) {
  return (
    <span
      className={`well inline-flex shrink-0 items-center font-mono leading-none tabular-nums ${
        small ? "h-6 px-1.5 text-[11.5px] text-silt" : "glow h-7 px-2 text-[12.5px] text-sodium"
      }`}
    >
      v{value}
    </span>
  );
}
