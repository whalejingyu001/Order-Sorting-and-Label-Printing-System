#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"

cd "$ROOT_DIR"

echo "Starting local Next.js dev server..."
echo "Open in browser: http://localhost:3000"
echo "Recommended first page: http://localhost:3000/test-guide"
echo ""

npm run dev
