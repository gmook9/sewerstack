# project-name

Made with [sewer](https://github.com/gmook9/sewerstack): Next.js, React Three Fiber, Tailwind and Supabase.

## Run it

```bash
npm run dev
```

Open http://localhost:3000. The scene lives in `src/scenes/Intro.tsx`.

## Where things go

| Path | What it's for |
| --- | --- |
| `src/scenes/` | Scenes. Each one is a component inside `<Stage>`. |
| `src/components/stage/` | The canvas, camera defaults and post effects. |
| `src/components/hud/` | Menus, subtitles, health bars. Regular HTML and Tailwind on top of the canvas. |
| `src/lib/audio.ts` | Load and play sounds with Howler. |
| `src/lib/supabase/` | Database clients for the browser, the server and the proxy. |
| `src/lib/scores.ts` | Example server actions that read and write a leaderboard. |
| `models/` | Raw `.glb` files straight from Blender. Not served. |
| `public/models/` | Optimized models. Run `npm run models` to fill it. |
| `supabase/migrations/` | Database schema as SQL. |

## Scripts

| Command | Does |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run models` | Compress everything in `models/` into `public/models/` |
| `npm run lint` | ESLint |
| `npm run typecheck` | Type check with `tsc --noEmit` |

## Database

Supabase is optional. Without keys the game still runs and `topScores()` returns an empty list.

1. Make a project at [supabase.com](https://supabase.com).
2. Copy `.env.example` to `.env.local` and fill in the URL and publishable key.
3. Push the schema:

```bash
npx supabase login
npx supabase init
npx supabase link
npx supabase db push
```

## Deploy

Create an empty repo on GitHub, then:

```bash
git remote add origin <your-repo-url>
git push -u origin main
```

Any host that runs Next.js works. On [Vercel](https://vercel.com/new) import the repo. If you use Supabase, add the two `NEXT_PUBLIC_SUPABASE_*` variables. No other config needed.
