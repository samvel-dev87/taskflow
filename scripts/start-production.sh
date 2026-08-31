#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"

echo "==> Starting TaskFlow (production)"
echo "==> PORT=${PORT:-not set}"
echo "==> NODE_ENV=${NODE_ENV:-not set}"

cd "$ROOT/backend"

echo "==> Running database migrations"
npx prisma migrate deploy

echo "==> Starting API server"
exec npm start
