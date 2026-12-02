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

## Order flow
ESCROW: PENDING(UNPAID) → bank slip (PENDING_VERIFICATION → admin) or PayHere webhook → IN_PROGRESS → DELIVERED → COMPLETED (wallet credit after clearance) · revision → IN_PROGRESS · dispute → admin release/refund.
BOOKING: PENDING → seller accepts → IN_PROGRESS → … (no money handled, commission 0).
DELIVERED orders auto-complete after 3 days via `GET /api/cron` (Bearer CRON_SECRET), run hourly.

## Not done yet (roadmap)
SMS OTP (Notify.lk/Text.lk) · email verification & password reset · 2FA for admins · S3/R2 storage adapter (needed on Vercel) · Sinhala/Tamil UI · notifications · buyer requests/job posts · seller levels · real-time chat (currently 4s polling).
