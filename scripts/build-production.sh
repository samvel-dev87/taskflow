#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"

echo "==> Building frontend"
cd "$ROOT/frontend"
export HUSKY=0
npm ci
VITE_API_URL=/api/v1 npm run build

echo "==> Building backend"
cd "$ROOT/backend"
export HUSKY=0
npm ci
npx prisma generate
npm run build

echo "==> Copying frontend dist to backend/public"
rm -rf "$ROOT/backend/public"
cp -r "$ROOT/frontend/dist" "$ROOT/backend/public"

echo "==> Production build complete"
