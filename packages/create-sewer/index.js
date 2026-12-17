#!/usr/bin/env node

import * as p from "@clack/prompts";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import pc from "picocolors";

const templateDir = join(dirname(fileURLToPath(import.meta.url)), "template");
const { version } = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));

const known = ["--yes", "-y", "--no-db", "--no-install", "--no-git", "--help", "-h", "--version", "-v"];
// Files that can already be in the folder, e.g. a fresh GitHub clone
const allowed = new Set([".git", ".DS_Store", "Thumbs.db", "LICENSE", ".idea", ".vscode"]);

const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith("-")));
const positional = args.find((a) => !a.startsWith("-"));

for (const flag of flags) {
  if (!known.includes(flag)) console.warn(pc.yellow(`Unknown option ${flag}, ignoring it. See --help.`));
}

if (flags.has("--help") || flags.has("-h")) {
  console.log(`
  ${pc.bold("create-sewer")} ${pc.dim(version)}

  Usage
    npm create sewer@latest ${pc.dim("[project-name] -- [options]")}
    pnpm create sewer ${pc.dim("[project-name] [options]")}

  npm needs ${pc.bold("--")} before options. pnpm, yarn and bun don't.

  Options
    -y, --yes       Skip questions and use the defaults
    --no-db         Leave out Supabase and the scores example
    --no-install    Don't install dependencies
    --no-git        Don't set up a git repo
    -h, --help      Show this
`);
  process.exit(0);
}

if (flags.has("--version") || flags.has("-v")) {
  console.log(version);
  process.exit(0);
}

// No terminal to answer questions (CI, piped input), so use the defaults
const yes = flags.has("--yes") || flags.has("-y") || !process.stdin.isTTY;
const pm = detectPackageManager();

p.intro(`${pc.bgYellow(pc.black(" sewer "))} ${pc.dim(`v${version}`)}`);

let name = positional;
if (!name) {
  if (yes) {
    name = "project-name";
  } else {
    const answer = await p.text({
      message: "Project name",
      placeholder: "project-name",
      defaultValue: "project-name",
      validate: (value) => (value ? checkName(value) : undefined),
    });
    if (p.isCancel(answer)) bail();
    name = answer;
  }
}

const problem = checkName(name);
if (problem) {
  p.cancel(problem);
  process.exit(1);
}

const target = resolve(process.cwd(), name);
const packageName = toPackageName(basename(target));
const shown = relative(process.cwd(), target) || ".";

if (existsSync(target)) {
  if (!statSync(target).isDirectory()) {
    p.cancel(`${pc.bold(shown)} is a file. Pick a folder name.`);
    process.exit(1);
  }
  const extra = readdirSync(target).filter((f) => !allowed.has(f));
  if (extra.length > 0) {
    p.cancel(`${pc.bold(shown)} already has files in it (${extra.slice(0, 3).join(", ")}). Pick an empty folder.`);
    process.exit(1);
  }
}

const hasRepo = existsSync(join(target, ".git"));

let db = !flags.has("--no-db");
let install = !flags.has("--no-install");
let git = !flags.has("--no-git") && !hasRepo;

if (!yes) {
  if (db) {
    const answer = await p.confirm({ message: "Add a Supabase database?", initialValue: true });
    if (p.isCancel(answer)) bail();
    db = answer;
  }
  if (install) {
    const answer = await p.confirm({ message: `Install dependencies with ${pm}?`, initialValue: true });
    if (p.isCancel(answer)) bail();
    install = answer;
  }
  if (git) {
    const answer = await p.confirm({ message: "Set up a git repo?", initialValue: true });
    if (p.isCancel(answer)) bail();
    git = answer;
  }
}

const copying = p.spinner();
copying.start("Copying files");
cpSync(templateDir, target, { recursive: true });
renameSync(join(target, "_gitignore"), join(target, ".gitignore"));
for (const file of ["package.json", "README.md", "src/app/layout.tsx", "src/components/hud/Title.tsx"]) {
  const path = join(target, file);
  writeFileSync(path, readFileSync(path, "utf8").replaceAll("project-name", packageName));
}
if (!db) dropDatabase(target);
copying.stop(`Created ${pc.bold(packageName)}`);

if (install) {
  p.log.step(`Installing with ${pm}`);
  const result = run(pm, ["install"], target, { stdio: "inherit", shell: process.platform === "win32" });
  if (result.status !== 0) {
    p.log.warn(`Install failed. Run ${pc.cyan(`${pm} install`)} inside the folder to try again.`);
    install = false;
  }
}

if (git && run("git", ["--version"], target).status === 0) {
  // -b needs git 2.28+
  if (run("git", ["init", "-q", "-b", "main"], target).status !== 0) {
    run("git", ["init", "-q"], target);
    run("git", ["symbolic-ref", "HEAD", "refs/heads/main"], target);
  }
  run("git", ["add", "-A"], target);
  const commit = run("git", ["commit", "-q", "-m", "Initial commit"], target);
  p.log.step(commit.status === 0 ? "Git repo ready" : "Git repo ready, nothing committed yet (set your git name and email first)");
}

const cd = relative(process.cwd(), target);
const steps = [
  cd && `cd ${/\s/.test(cd) ? `"${cd}"` : cd}`,
  !install && `${pm} install`,
  `${pm === "npm" ? "npm run" : pm} dev`,
].filter(Boolean);

p.note(steps.map((s) => pc.cyan(s)).join("\n"), "Next");
p.outro(`Scene is in ${pc.yellow("src/scenes/Intro.tsx")}`);

// Strip Supabase, the scores example and their docs
function dropDatabase(dir) {
  for (const path of ["src/lib/supabase", "src/lib/scores.ts", "src/proxy.ts", "supabase", ".env.example"]) {
    rmSync(join(dir, path), { recursive: true, force: true });
  }

  const pkgPath = join(dir, "package.json");
  const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
  for (const dep of ["@supabase/ssr", "@supabase/supabase-js", "server-only"]) delete pkg.dependencies[dep];
  writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`);

  edit(join(dir, ".gitignore"), (text) => text.replace(/^supabase\/.*\n/gm, ""));
  edit(join(dir, "README.md"), (text) =>
    text
      .replace("React Three Fiber, Tailwind and Supabase.", "React Three Fiber and Tailwind.")
      .replace(/^\| `(src\/lib\/supabase\/|src\/lib\/scores\.ts|supabase\/migrations\/)`.*\n/gm, "")
      .replace(/## Database\n[\s\S]*?(?=## Deploy)/, "")
      .replace(" If you use Supabase, add the two `NEXT_PUBLIC_SUPABASE_*` variables.", ""),
  );
}

function edit(path, change) {
  writeFileSync(path, change(readFileSync(path, "utf8")));
}

function run(command, commandArgs, cwd, options = {}) {
  return spawnSync(command, commandArgs, { cwd, stdio: "ignore", ...options });
}

function detectPackageManager() {
  const ua = process.env.npm_config_user_agent ?? "";
  if (ua.startsWith("pnpm")) return "pnpm";
  if (ua.startsWith("yarn")) return "yarn";
  if (ua.startsWith("bun")) return "bun";
  return "npm";
}

function checkName(value) {
  // Allow a full Windows path like C:\games\my-game, nothing else with a colon
  const rest = value.replace(/^[a-zA-Z]:[\\/]/, "");
  if (/[<>:"|?*]/.test(rest)) return "That name has characters folders can't use.";
  return undefined;
}

function toPackageName(value) {
  return (
    value
      .trim()
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/^[._]/, "")
      .replace(/[^a-z0-9-~]+/g, "-")
      .replace(/^-+|-+$/g, "") || "project-name"
  );
}

function bail() {
  p.cancel("Stopped.");
  process.exit(1);
}
