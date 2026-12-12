# sewer

Build 3D games and cutscenes with the JavaScript ecosystem. Ship them anywhere, Steam included.

```bash
npm create sewer@latest project-name
```

Built with Next.js, React, TypeScript, Three.js, React Three Fiber, Drei, Postprocessing, Tailwind CSS, Motion, Howler, Supabase and glTF Transform.

Host it anywhere that runs Next.js. The docs use Vercel.

## Repo

| Path | |
| --- | --- |
| `packages/create-sewer` | The `create-sewer` command and the template it copies |
| `site` | The website |

## Working on it

```bash
npm install
npm run dev                                         # site on localhost:3000
node packages/create-sewer/index.js ../test-project # try the CLI locally
```

The site reads the template folder at build time, so the file tree matches what gets installed. Versions come from npm and refresh daily.
