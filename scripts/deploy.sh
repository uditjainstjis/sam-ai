#!/usr/bin/env bash
# Deploy to production and keep sam-ai.vercel.app pointing at it.
# (sam-ai.vercel.app can't be a project domain — Vercel says another project holds the name — so it's an alias
#  that must be re-pointed after every deploy, including GitHub-triggered ones: run `scripts/deploy.sh alias`.)
set -euo pipefail
cd "$(dirname "$0")/.."
if [ "${1:-}" != "alias" ]; then vercel deploy --prod --yes; fi
url=$(vercel ls sam-ai --prod 2>/dev/null | grep -oE 'https://sam-[a-z0-9]+-udit-jains-projects-c30e12bd\.vercel\.app' | head -1)
vercel alias set "$url" sam-ai.vercel.app
