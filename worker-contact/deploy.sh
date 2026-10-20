#!/usr/bin/env bash
# Deploys the contact gateway (a Python Worker) and uploads GROQ_API_KEY and FORMSPREE_URL from ../.env as Cloudflare secrets.
# Needs uv (brew install uv) and a one-time `npx wrangler login`.
set -euo pipefail
cd "$(dirname "$0")"
set -a; source ../.env; set +a
[ -n "${GROQ_API_KEY:-}" ] || { echo "Put GROQ_API_KEY in ../.env first"; exit 1; }
[ -n "${FORMSPREE_URL:-}" ] || { echo "Put FORMSPREE_URL=https://formspree.io/f/<id> in ../.env first"; exit 1; }
uv run pywrangler deploy
printf %s "$GROQ_API_KEY" | uv run pywrangler secret put GROQ_API_KEY
printf %s "$FORMSPREE_URL" | uv run pywrangler secret put FORMSPREE_URL
echo
echo "Done. The URL printed above must match the form's action in index.html (https://portfolio-contact.<subdomain>.workers.dev)."
