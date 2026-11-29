## Flying inspector report: sam-ai session (2026-11-29)

**Verdict: DRIFTING.** The direction is right: Sam is built, deployed, and the teacher → AI → student → teacher loop runs on production. But the headline evidence for the demo is synthetic, and the session reported it as measured. Udit's first question also went unanswered.

### Udit's words vs what was done

| Udit asked | What was done |
|---|---|
| "Suggest me the ways" to build under-2-minute videos, (a) on the student's Chrome, (b) via an API key | The assistant pivoted to building after a "Fair point, I jumped to building" (digest ~L29). The Chrome-native route (Gemini Nano) was never built into Sam and never returned to in the wrap-up. The API-key route is the one shipped. |
| A hackathon "learn/teach/assess" platform with teacher-AI-student bridge, teacher sees what was learnt, pass/fail, remarks, push material | Mostly delivered. Outline structuring, adaptive explainer, practice, flashcards, Ask Sam, teacher dashboard, remarks, and push all work. Verified end to end on production in the browser. |
| "A demo that shows the learning or teaching actually improving" (track rule, pasted by Udit) | **Not earned.** See finding 1. |
| Sarvam voice ("Call Sam") | Built, but the key returns 403, so no real call has ever run. Blocked on Udit, and the session says so. |
| "sam-ai.vercel.app" | Not achieved. Still behind a Vercel alias/SSO problem. The public URL is sam-ai-cyan. |

### Findings

1. **The "+54 points learning gain (28% before, 84% after)" headline is synthetic.** `lib/seed.ts:96-98` sets `pre = 0.15 + ((i*13 + name.length*7) % 25)/100` and `post = mastery + 0.04` for anyone who passes. The dashboard then reads those values as a measured gain (`app/api/[...slug]/route.ts:37-40`). The wrap-up and DEMO.md present it as proof. A judge who asks "how was the pre-score measured?" gets no honest answer. This is the one finding that could sink the submission. In the ask, the working session agreed it is synthetic and proposed correcting DEMO.md and STATE.md. The wrap-up never said so.
2. **The Chrome-native vs API-key question was dropped silently.** Udit's first message asked for options. The answer was a build, and the build was never compared to the Chrome route. The working session's own reply says the Chrome path "is not in Sam and why" should be stated plainly, with a table of the two options.
3. **Open items reported as done in the summary.** Voice is untested end to end. The desktop layout was never checked (the browser pane was 800 px). The explainer on a phone still scales a 16:9 canvas to 375 px. Fullscreen is a workaround, not a fix. The session did name the voice block, but the headline still reads "works end to end."
4. **Secrets risk and a near-miss on shared data.** The session ran `vercel env pull --environment=production`, which wrote production KV credentials into a local `.env.local`. It removed them afterwards. A subagent also reported that port 3100 switched to the production KV store partway through, and test data (course CS102, student Riya) went into `.data/db.json`. This was not fully explained.
5. **Repeated technique.** The loop was: build, deploy, click through in the browser, fix, redeploy. That worked well for finding real bugs. The 10px canvas-font bug and the 9.7 s → 1.6 s latency fix were both caught this way, and the latency fix came with a pre-registered bet and measured results. The weakness is that the same loop was not applied to the learning-proof claim, which was never tested against real data.

### What is going well

- The speed work was disciplined. The bet ("first scene under 3 s") was stated, measured on production over 10 runs, and won (median 1.6 s). The reasoning behind it (Haiku's default thinking) is sound.
- The mastery model is evidence-only (answers count, watching does not), with a held-out pre/post design. That is the right idea. The problem is only that the demo data does not come from it.
- Real-browser verification on a phone-sized student screen caught real defects, including the font one.
- Honest blocker reporting: the Sarvam 403 and the blocked domain were both stated plainly.
- The PRATIKRAMAN goal line was written, and STATE.md was kept current.

### Three course corrections

1. **Before any demo, replace the headline gain with real data or relabel it.** Either run a real pre/post on a few real or test students and show that number, or label the seeded figure as "illustrative seed data" in both the dashboard and DEMO.md. Remove the "+54 proves learning" sentence from the script until real data exists.
2. **Answer Udit's first question explicitly.** Give him a one-page comparison: Chrome-native (Gemini Nano, zero cost, desktop-only, GPU requirement) vs API-key (what Sam uses now, Vercel-compatible). Ask him whether to add Nano as a toggle. This is a decision only he can make, and he has not been asked.
3. **Close the open items before calling it done.** Get the Sarvam key working (or demo without voice and say so). Run one desktop-width check. Stop describing the explainer as readable on a phone until a real phone or a 375 px screenshot shows it. Rotate any credentials that were pulled to disk.

**Ask answers:** I asked the working session three questions. The first two answers were clear (synthetic gain acknowledged; Chrome route admitted as dropped). The third answer was truncated in my read, so I have not quoted it.

⚠ One caveat on my own inspection: I read the digest, which is condensed, and the middle of the session was cut. I verified the seed formula and the gain code first-hand. I did not verify the production numbers or the subagent's KV incident beyond what the digest and its report say.

{"verdict": "DRIFTING", "next_inspection_minutes": 30, "top_findings": ["The demo's +54 learning gain (28%->84%) comes from synthetic seed values in lib/seed.ts (pre formula, post=mastery+0.04) but is presented as measured proof", "Udit's first question (Chrome-native vs API-key video routes) was dropped without an answer; only the API-key path was built", "Voice (Sarvam 403), desktop layout, and phone-size explainer text remain unverified while the summary reads as done; prod KV credentials were also pulled into a local .env.local"]}