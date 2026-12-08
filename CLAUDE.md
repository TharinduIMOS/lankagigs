# LankaGigs: notes for Claude / developers

Sri Lankan freelance marketplace for graphic designers, video editors, photographers and photo editors.

## Stack
Next.js 15 (App Router, server actions) · TypeScript · Tailwind v4 · PostgreSQL + Prisma 6 · argon2 · sharp · vitest

## Commands
- `npm run dev`: dev server (needs Postgres + `.env`, see `.env.example`)
- `npx prisma migrate dev --name <name>`: change schema
- `npm run db:seed`: categories + admin (`ADMIN_EMAIL`, `ADMIN_PASSWORD` env)
- `npm test`: unit tests · `npx tsc --noEmit` · `npx next lint` · `npm run build`

## Layout
- `prisma/schema.prisma`: data model (User, Gig/GigPackage, PortfolioItem, Order/OrderEvent, Conversation/Message, Review, WalletTransaction, Withdrawal, Setting, AuditLog, RateLimit)
- `src/lib/`: auth (DB sessions, httpOnly cookie), storage (uploads), orders (state machine + wallet), payhere, settings, rate-limit, contact-filter, validation
- `src/app/actions/`: all mutations (server actions). Every action re-checks the user and ownership.
- `src/app/api/`: files (private access checks), payhere/notify (webhook), messages (chat polling), cron (auto-complete)
- `src/app/admin/`: admin panel. `src/app/dashboard/`: user dashboard.

## Rules to keep
- Every mutation: `requireUser/requireSeller/requireAdmin`, then load the record **scoped to the user** (no IDOR).
- Validate input with zod / explicit checks; never trust client prices: price comes from `GigPackage`.
- Uploads only through `saveImage` / `savePrivateFile` (magic-byte check, re-encode, EXIF stripped). Private files use `priv/` keys and must be authorised in `api/files`.
- Chat/order text goes through `filterContactInfo`.
- Don't rely on a submit button's `name`/`value` in server-action forms (React drops it): use hidden inputs or a select.
- Order status changes go through `src/lib/orders.ts` helpers inside transactions; log with `addEvent`; admin actions log with `audit`.
- Payment mode (BOOKING / ESCROW / BOTH), commission and clearance days are admin settings (`Setting` table).

## Deployment (Vercel)
- `vercel.json`: build runs `scripts/vercel-build.sh` (migrate + seed on the unpooled URL, then `next build`); daily cron hits `/api/cron` (Vercel sends `CRON_SECRET` as Bearer).
- Postgres on Neon: `DATABASE_URL` (pooled, runtime); migrations use `DIRECT_URL` or Neon's `DATABASE_URL_UNPOOLED` if set.
- Files: object storage via `S3_*` env vars (Cloudflare R2) or the Neon integration's `AWS_*` vars (bucket auto-detected, see `src/lib/storage-config.ts`); without them storage is local disk. Uploads are capped at 4 MB on Vercel (`MAX_UPLOAD_MB` in constants).

## Order flow
ESCROW: PENDING(UNPAID) → bank slip (PENDING_VERIFICATION → admin) or PayHere webhook → IN_PROGRESS → DELIVERED → COMPLETED (wallet credit after clearance) · revision → IN_PROGRESS · dispute → admin release/refund.
BOOKING: PENDING → seller accepts → IN_PROGRESS → … (no money handled, commission 0).
DELIVERED orders auto-complete after 3 days via `GET /api/cron` (Bearer CRON_SECRET), daily on Vercel.

## Not done yet (roadmap)
SMS OTP (Notify.lk/Text.lk) · email verification & password reset · 2FA for admins · direct-to-R2 uploads (Vercel caps request bodies at 4.5 MB) · Sinhala/Tamil UI · notifications · buyer requests/job posts · seller levels · real-time chat (currently 4s polling).
