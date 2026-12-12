import { Run, type Note, type Script } from "@/components/files/Run";
import { cliVersion, tree } from "@/lib/content";
import { Section } from "./Section";

const scripts: Script[] = [
  { name: "dev", runs: "next dev", what: "Dev server, hot reload" },
  { name: "build", runs: "next build", what: "Production build" },
  { name: "start", runs: "next start", what: "Serve the build" },
  { name: "models", runs: "node scripts/models.mjs", what: "Compress 3D models" },
  { name: "lint", runs: "eslint", what: "Lint the code" },
  { name: "typecheck", runs: "tsc --noEmit", what: "Check types" },
];

const notes: Record<string, Note> = {
  models: { tag: "raw exports", text: "Drop .glb or .gltf files here. Not served. Run npm run models to compress them." },
  "public/models": { tag: "compressed output", text: "Where npm run models writes. Load with useGLTF(\"/models/name.glb\")." },
  "scripts/models.mjs": { tag: "runs glTF Transform", text: "Meshopt for meshes, WebP for textures. Prints the size before and after." },
  "src/app/page.tsx": { tag: "home page", text: "Puts the stage, the intro scene and the title together." },
  "src/components/hud": { tag: "HTML over the canvas", text: "Plain React and Tailwind on top of the 3D. Title.tsx fades in with Motion." },
  "src/components/stage/Stage.tsx": { tag: "canvas, camera, effects", text: "Shadows, bloom, grain and vignette. Pass effects={false} for menus or slow devices." },
  "src/lib/audio.ts": { tag: "Howler helpers", text: "sound() loads a file once and reuses it. play() plays a one-off sound and returns its id." },
  "src/lib/scores.ts": { tag: "server actions", text: "topScores() reads the best ten. saveScore() adds one for the signed-in player." },
  "src/lib/supabase": { tag: "browser, server, proxy clients", text: "They return null until the keys are set, so the game runs without a database." },
  "src/lib/utils.ts": { tag: "cn()", text: "Joins class names. Later Tailwind classes win." },
  "src/proxy.ts": { tag: "Next.js proxy", text: "Refreshes the Supabase session on each request. Skips models, textures and audio." },
  "src/scenes/Intro.tsx": { tag: "start here", text: "Starter scene with a lamp, an object and a slow camera push-in. Swap it for your own." },
  "supabase/migrations": { tag: "database schema", text: "A scores table with Row Level Security. Anyone can read. Signed-in players add their own." },
  ".env.example": { tag: "copy to .env.local", text: "Your Supabase URL and publishable key. Leave empty to run without a database." },
  "next.config.ts": { tag: "React Compiler on", text: "The compiler handles memoization." },
};

export function Files() {
  return (
    <Section id="files" title="Files" icon="folder">
      <Run lines={tree()} notes={notes} scripts={scripts} version={cliVersion()} />
    </Section>
  );
}
