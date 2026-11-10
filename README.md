# Comipro Platform

Current published version and verified launch status: [2026-10-22 recruitment and permissions release](COMIPRO_RECRUITMENT_RELEASE_2026-10-22.md).

Staff access and role assignment: [recruitment permissions guide](docs/recruitment-permissions.md).

Comipro is an integrated services platform that connects companies and individuals with reliable digital and field services through one centralized ordering, payment, tracking, messaging, and support experience.

## Architecture

Official-logo integration and public candidate recruitment are documented in [the recruitment rollout guide](docs/LOGO_AND_PUBLIC_RECRUITMENT.md). Public form: `/recrutement`. Private management: `/admin/recruitment/applications`.

- Next.js App Router
- Supabase Auth and PostgreSQL
- Public marketplace browsing
- Client dashboard for orders, messages, notifications, profile, billing, and support
- Admin dashboard for orders, services, users, support, notifications, uploads, analytics, and logs
- File-backed service catalog in `src/lib/services/catalog.ts` with database-managed services foundation

## Local Setup

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Environment

Copy `.env.example` to `.env` and fill the values.

Required:

```bash
NEXT_PUBLIC_SITE_URL=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

Server-only secrets such as `SUPABASE_SERVICE_ROLE_KEY`, OAuth secrets, email provider keys, and rate-limit tokens must never be exposed in browser code.

## Supabase Setup

1. Create or open the Supabase project.
2. Add public URL and publishable/anon key to `.env` and Vercel.
3. Run `supabase_schema.sql` for a fresh database.
4. Apply only the Comipro migrations listed in [the rollout guide](docs/LOGO_AND_PUBLIC_RECRUITMENT.md). Do not apply the `20260723_crave_*` files to Comipro.
5. Enable email/password signup.
6. Configure OAuth providers only after valid Google/Apple credentials exist.

## Deploy

Read [the rollout guide](docs/RECRUITMENT_IMPLEMENTATION.md) first. The recruitment portal requires database migrations and server-only credentials, not just a frontend deployment.

```bash
npm run build
npx vercel --prod --yes
```

## Recovery Note

Crave restaurant code was moved into `crave-backup-20260726` so Comipro can deploy cleanly again. Use a separate project folder and Vercel project for Crave to avoid overwriting Comipro.
