# LankaGigs 🇱🇰

Marketplace for Sri Lankan creative freelancers: portfolios, gigs with Basic/Standard/Premium packages, orders, chat, reviews, wallet and an admin panel. Payments via PayHere or bank slip (escrow), or booking-only mode.

## Run locally
```bash
cp .env.example .env        # fill DATABASE_URL etc.
npm install
npx prisma migrate deploy
ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='a-strong-password' npm run db:seed
npm run dev
```

See `CLAUDE.md` for architecture, security rules and roadmap.

## Production checklist
- HTTPS (Cloudflare in front), `APP_URL` set to the real domain
- Strong `CRON_SECRET`; call `/api/cron` hourly
- PayHere live merchant ID/secret, `PAYHERE_SANDBOX=false`, notify URL reachable
- Persistent disk for `STORAGE_DIR` (VPS) or add an S3/R2 adapter in `src/lib/storage.ts`
- Daily Postgres backups
- Legal pages reviewed by a lawyer
