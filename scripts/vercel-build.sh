#!/usr/bin/env bash
# Vercel build: run migrations on the direct (unpooled) connection, seed, then build.
set -euo pipefail
MIGRATE_URL="${DIRECT_URL:-${DATABASE_URL_UNPOOLED:-${POSTGRES_URL_NON_POOLING:-$DATABASE_URL}}}"
DATABASE_URL="$MIGRATE_URL" npx prisma migrate deploy
DATABASE_URL="$MIGRATE_URL" npx prisma db seed
npx next build
