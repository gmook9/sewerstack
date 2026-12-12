// models/*.glb -> public/models/*.glb
// meshopt + webp textures. useGLTF loads these as is

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { basename, extname, join } from "node:path";

const input = "models";
const output = join("public", "models");
const cli = join("node_modules", "@gltf-transform", "cli", "bin", "cli.js");

if (!existsSync(cli)) {
  console.error("glTF Transform isn't installed. Run npm install first.");
  process.exit(1);
}

mkdirSync(output, { recursive: true });
const files = readdirSync(input).filter((f) => [".glb", ".gltf"].includes(extname(f).toLowerCase()));

if (files.length === 0) {
  console.log("Nothing to do. Put .glb or .gltf files in models/ first.");
  process.exit(0);
}

const kb = (n) => `${(n / 1024).toFixed(0)} KB`;

for (const file of files) {
  const src = join(input, file);
  const dest = join(output, `${basename(file, extname(file))}.glb`);

  // No shell, so names with spaces or quotes are fine
  const result = spawnSync(
    process.execPath,
    [cli, "optimize", src, dest, "--compress", "meshopt", "--texture-compress", "webp"],
    { encoding: "utf8" },
  );

  if (result.status !== 0) {
    console.error(`Failed: ${file}`);
    console.error(result.stderr || result.stdout);
    process.exitCode = 1;
    continue;
  }

  console.log(`${file}  ${kb(statSync(src).size)} -> ${kb(statSync(dest).size)}`);
}
