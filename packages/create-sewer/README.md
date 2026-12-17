# create-sewer

Start a Next.js project for games and cutscenes.

```bash
npm create sewer@latest project-name
```

Also works with `pnpm create sewer`, `yarn create sewer` and `bun create sewer`.

## Options

With npm, put `--` before options. pnpm, yarn and bun don't need it.

```bash
npm create sewer@latest project-name -- --yes --no-git
```

| Flag | Does |
| --- | --- |
| `-y`, `--yes` | Skip the questions and use the defaults |
| `--no-db` | Leave out Supabase and the scores example |
| `--no-install` | Don't install dependencies |
| `--no-git` | Don't set up a git repo |

## What's in it

Next.js 16, React 19, TypeScript, Three.js, React Three Fiber, Drei, Postprocessing, Tailwind CSS 4, Motion, Howler, Supabase (optional) and glTF Transform. Host it anywhere that runs Next.js. The docs use Vercel.

See the [main repo](https://github.com/gmook9/sewerstack) for more.
