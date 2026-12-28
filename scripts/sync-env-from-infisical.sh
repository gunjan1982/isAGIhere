#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

if [ -f .env.infisical ]; then
  set -a
  # shellcheck disable=SC1091
  source .env.infisical
  set +a
fi

ENVIRONMENT="${INFISICAL_ENV:-prod}"
SECRET_PATH="${INFISICAL_PATH:-/isagihere}"
OUTPUT_FILE="${1:-.env.local}"

if ! command -v infisical >/dev/null 2>&1; then
  echo "ERROR: infisical CLI is not installed."
  exit 1
fi

infisical export \
  --env "$ENVIRONMENT" \
  --path "$SECRET_PATH" \
  --format dotenv \
  --output-file "$OUTPUT_FILE" >/dev/null

chmod 600 "$OUTPUT_FILE"
echo "Wrote $OUTPUT_FILE from Infisical env=$ENVIRONMENT path=$SECRET_PATH"
