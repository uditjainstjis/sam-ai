# Sam: the tutor your teacher can see

Teachers upload a course outline. Sam structures it, teaches every student their own way (language, style, interests, pace), remembers how each one learns, and shows the teacher exactly what was learnt: a mastery heatmap, held-out pre/post checks, AI remarks and pass status. Teachers can push a video or a practice set to one student or the whole class.

Live: https://sam-ai.vercel.app · Demo script: [DEMO.md](DEMO.md)

## Run locally
```bash
npm install
npm run dev
```
Without `ANTHROPIC_API_KEY`, AI calls go through the local `claude` CLI (slow, but free on a Claude plan), and data is stored in `.data/db.json`.
In production, set `ANTHROPIC_API_KEY` plus Upstash Redis (`KV_REST_API_URL`, `KV_REST_API_TOKEN`).

## Map
- `lib/`: learning model (`mastery.ts`, check with `node lib/mastery.check.ts`), prompts, data store, seed class
- `app/api/[...slug]/route.ts`: the whole API
- `components/Player.tsx`: the explainer engine. The model streams one scene per line, and the browser animates and narrates each scene as it arrives (prototype in `reference/`)
- `app/teacher/**`, `app/join`, `app/learn/**`: teacher and student apps
