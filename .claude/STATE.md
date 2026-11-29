# Sam (sam-ai) — STATE (rewrite as facts change)
Objective: Sam on sam-ai.vercel.app — teacher uploads course outline -> AI structures it (editable, teacher sets aim/motivation) -> each student gets an adapted path (explainer video USP, practice, Ask Sam, flashcards) with memory of how they learn -> teacher sees what each student learnt (held-out pre/post), pass/fail, AI remarks, pushes material live. Teacher-AI-Student bridge.
Done when: deployed; teacher tab + student tab on 2 devices complete the loop with real Claude calls; demo uses a CS outline (DEMO_OUTLINE in lib/seed.ts).
Track: hackathon "learn/teach/assess" — judged on a clearly defined learner/teacher + demo showing learning improving. Scope K-12 → university.
Udit: "build real flagship on every part" (no deadline). Avoid button clutter: 4 student tabs only (Explain, Practice, Ask Sam, Flashcards); course map = mind map.

## Architecture (all built)
- lib/: types, db (Upstash REST or .data/db.json; /tmp on Vercel w/o Redis = broken across instances), ai (Anthropic SDK if ANTHROPIC_API_KEY else `claude -p` CLI), mastery (Elo, evidence-only; `node lib/mastery.check.ts`), prompts, seed (DEMO_OUTLINE, 5 personas), verdict (rules), store, slug.
- app/api/[...slug]/route.ts: every endpoint (GET courses/course/student/code/demo; POST outline, course-save, seed-class, remark, push, join, profile, explain(stream), quiz, answer, check, check-result, tutor(stream), memory, cards, card-review, push-open).
- components/ui.tsx (tokens/primitives), components/Player.tsx (canvas scene player, ported from reference/index.html).
- Teacher pages (app/teacher/**) + student pages (app/join, app/learn/**) built by 2 subagents 2026-11-29.
- Icon: ChatGPT-generated (brand/), app/icon.png, app/apple-icon.png, public/sam-mark.png.

## Measured (2026-11-29, local, CLI fallback = slower than API)
outline 20.2 s (12 concepts) · explain first byte 1.8 s, 5 scenes in 8.5 s · quiz 24.6 s (5 q) · memory 7.7 s · remark 15.8 s · seed 0.1 s.
Video USP earlier: offline first scene 0.35 s; CLI 5-31 s (n=7). Direct-API latency NOT measured yet (no key).

## Measured on PROD (real API, 2026-11-29)
- Haiku 5.5 thinks by default (adaptive, effort medium) -> explainer first scene median 9.73 s (n=10). Fix in lib/ai.ts: FAST routes send thinking disabled + effort low -> first scene median 1.57 s, max 2.66 s, total 5.4 s (n=10). BET WON (<3 s).
- quiz 9-15 s (n=3) after fix (was 16-21). remark (Sonnet) 3.7 s, memory 1.3 s, outline ~20 s.
- Vercel sensitive env vars pull as EMPTY -> can't run the API key locally; measure on prod.

## Voice (Sarvam, added 2026-11-29 on Udit's ask)
lib/voice.ts: saaras:v4 STT (codemix for Hinglish), bulbul:v4-flash TTS (simran_en_edtech / simran_enhi_companion / ishita_hi_edtech). Routes: POST /api/stt (multipart), /api/tts, GET /api/voice. components/voice/VoiceCall.tsx (VAD, barge-in, sentence-pipelined TTS). Player narrates with Sarvam when enabled. Needs SARVAM_API_KEY (Udit). Untested until key exists.

## Credits (official support article 17154008)
Ultra = $200/mo API credits, no rollover, used before purchased credits. Claim: claude.ai Settings > Billing > "API credits" > Link organization (1 Console org). Keys from that org draw the credits (inference: incl. from Vercel).

## Verified on prod in browser (2026-11-29, phone viewport for student)
demo class -> dashboard (+54 gain, verdicts) · join YH3NMR as Arjun -> Hinglish/cricket onboarding -> pre-check 25% saved -> explainer first scene 1.4-2.0 s, Hinglish+cricket personalised -> teacher sees Arjun live + specific AI remark (they/them) -> push video -> "From Prof. Rao · 2 new" on student home.
Fixed during it: canvas font used CSS var (invalid ctx.font -> 10px text); network-drop retry for safe calls.
Junk in prod demo class: 2 test pushes to Arjun (one empty, one doubled note); test student Arjun; extra CS102 courses ES63V9, BSZGNK from API tests.

## Open / blocked on Udit
1. DONE: ANTHROPIC_API_KEY (prod) + Upstash KV env.
2. DONE 2026-11-29: sam-ai.vercel.app is PUBLIC. It's an alias (Vercel: name 'assigned to another project', can't be a project domain) + SSO protection disabled on project (Udit approved). After every deploy (incl. GitHub auto-deploys) run `scripts/deploy.sh alias`. Never `vercel alias rm` it — that took the site down once.
3. SARVAM_API_KEY is set but Sarvam answers 403 'Invalid or missing authentication credentials' (trim didn't help) -> key value wrong/inactive. Udit to re-copy from dashboard.sarvam.ai: `vercel env rm SARVAM_API_KEY production` then add again; then `python3 -I /tmp/sam-voice.py https://sam-ai-cyan.vercel.app` (round-trip test).
