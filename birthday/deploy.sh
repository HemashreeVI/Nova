#!/usr/bin/env bash
# Build and deploy the birthday site to Vercel (project: happy-birthday-fawaz).
# Needs a Vercel token: run with VERCEL_TOKEN=... ./deploy.sh
set -e
cd "$(dirname "$0")"
npm run build
OUT="${DEPLOY_DIR:-/tmp/happy-birthday-fawaz}"
mkdir -p "$OUT" && cp -r dist/. "$OUT/"
cd "$OUT" && npx --yes vercel@latest deploy --prod --yes --token "${VERCEL_TOKEN:?set VERCEL_TOKEN}"
