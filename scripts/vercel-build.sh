#!/usr/bin/env bash
# Vercel build: run migrations on the direct (unpooled) connection, seed, then build.
set -euo pipefail

RUNTIME_URL="${DATABASE_URL:-${POSTGRES_PRISMA_URL:-${POSTGRES_URL:-}}}"
MIGRATE_URL="${DIRECT_URL:-${DATABASE_URL_UNPOOLED:-${POSTGRES_URL_NON_POOLING:-$RUNTIME_URL}}}"

if [ -z "$MIGRATE_URL" ]; then
  echo ""
  echo "ERROR: No database connection string found."
  echo "In Vercel: Storage tab -> create/select a Neon Postgres database -> Connect to this project"
  echo "(tick Production, Preview and Development), then redeploy."
  echo "Expected one of: DATABASE_URL, POSTGRES_PRISMA_URL, POSTGRES_URL"
  echo ""
  exit 1
fi

DATABASE_URL="$MIGRATE_URL" npx prisma migrate deploy
DATABASE_URL="$MIGRATE_URL" npx prisma db seed
npx tsx scripts/check-storage.ts || echo "WARNING: object storage is not working; uploads will fail."
DATABASE_URL="$RUNTIME_URL" npx next build
