#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

if [ ! -f .env.local ]; then
  if command -v infisical >/dev/null 2>&1; then
    echo "No .env.local found; exporting production secrets from Infisical..."
    bash scripts/sync-env-from-infisical.sh .env.local
  else
    echo "ERROR: .env.local is required. Copy .env.example to .env.local and fill in secrets, or install/login to Infisical."
    exit 1
  fi
fi

set -a
source .env.local
set +a

: "${VITE_CLERK_PUBLISHABLE_KEY:?VITE_CLERK_PUBLISHABLE_KEY is required in .env.local}"
: "${VITE_CLERK_PROXY_URL:?VITE_CLERK_PROXY_URL is required in .env.local}"

echo "Building frontend..."
PORT=5173 BASE_PATH=/ pnpm --filter @workspace/ai-hub run build

echo "Deploying to GCP..."
bash deploy-gcp.sh
