# 🪷 PRATIKRAMAN — Sam
Goal (Udit, 2026-11-29): "make student outstanding on acads via adapting through self learning ... teacher can evaluate the student and know what the student learnt using the AI and even can interfere to launch more material ... bridged connection between Teacher-AI-Student" + "build real flagship on every part" + voice via Sarvam ("on an audio call on browser student cud be voice chatted").

## Factors found while working
| factor | options seen | tried (counted) | result |
|---|---|---|---|
| explainer latency | CLI / API+thinking / API no-thinking | 7+10 CLI, 10 API-thinking, 10 API-no-thinking | 1.57 s median first scene (no-thinking) |
| quiz latency | API no-thinking 5 q JSON | 3 | 9-15 s; untried: stream questions one by one, n=3 first |
| proof of learning | Elo mastery / held-out pre-post | both built; seed has pre/post | dashboard +54 pts shown on prod |
| voice | Sarvam STT/TTS, Web Speech | Sarvam 0 successful (403 key), Web Speech fallback works | key invalid — Udit to check |
| narration voice | Web Speech / Sarvam bulbul | Web Speech only verified | Sarvam untested |
| network robustness | retry safe calls | 1 (built) | flaky Wi-Fi killed outline call once |
| phone video legibility | inline 16:9 / fullscreen | fullscreen button built, untested on real phone | — |
| domain | alias / project domain | alias behind SSO | Udit to run alias rm + domains add |

## Untried
- streaming quiz (first question in ~3 s), real 2-device demo with Udit's phone, Sarvam voice end-to-end, teacher push → student live on prod (verified only locally by agent), eval of no-thinking quality.
