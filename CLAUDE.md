@.claude/STATE.md
@AGENTS.md

- Next.js 16.4 with cacheComponents: read node_modules/next/dist/docs before using any Next API from memory.
- AI: server uses ANTHROPIC_API_KEY (Console org linked to Udit's Max plan; monthly API credits). Without a key, local dev falls back to the `claude -p` CLI (slow, 5-31 s first token).
- Never put an API key in client code or in git. The user adds keys himself (`vercel env add`).
