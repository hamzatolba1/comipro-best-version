# Recruitment Implementation

The subsequent official-logo/public-candidate work is documented in [Logo and Public Recruitment](LOGO_AND_PUBLIC_RECRUITMENT.md). That guide adds the public `/recrutement` form and the `20261015_public_recruitment_applications.sql` migration; follow its complete migration whitelist for the latest deployment.

## Checklist
- [x] Read implementation brief and all nine PDF pages; inspect existing routes, auth, schema and deployment.
- [x] Add isolated recruitment schema, RLS, secure attribution and validation.
- [x] Add Arabic/French visitor flow and member registration/login.
- [x] Add member follow-up dashboard and administrator management/content/export.
- [x] Verify migration permissions, automated tests, build and browser layouts.
- [x] Document external setup and remaining findings.

## Initial Findings
- Existing stack: Next.js 16, React 19, Supabase SSR/Auth/PostgreSQL, Tailwind 4, Zod.
- No recruitment routes or tables exist. Auth and admin role checks can be reused.
- Current CSP does not permit YouTube embeds or its player API.
- Mobile auth links are displayed even when signed in; theme button only enables dark mode.
- Several old Crave migrations remain in the database directory. Do not apply those to Comipro.
- Rate-limit environment variables exist but the current implementation uses process-local memory.
- Git metadata is unavailable as a usable repository in this checkout; preserve all existing files.
- Public production URL could not be inspected through the web tool. No production parity assumed.
- Baseline TypeScript check passed.

## Delivered Scope

Recruitment is an independent, bilingual Arabic/French area inside the existing Comipro application. Public visitors follow an active member's referral, choose one interest, view the configured video, and submit a consent-based contact request. Pending applicants cannot see leads; administrators manually verify membership before activation. Active members can access only their own leads, follow-up notes and share links.

The existing administrator role controls applications, lead follow-up, summaries, safe CSV exports, shared translated content, privacy/consent text, video settings, media, and account-email processing at `/admin/recruitment`. There is no public administrator signup or new hardcoded administrator password.

Corporate repairs include authenticated mobile navigation, theme/language hydration, public service availability, disabled-service handling, saved services, support-ticket replies, real notifications, actual payment records, atomic order events, blocked-account database policies, and guarded mutation APIs. Existing routes remain in place.

## Safe Rollout

1. Back up the existing Comipro database and storage objects separately; record the current Vercel deployment. Database backups do not include Storage files ([Supabase backup documentation](https://supabase.com/docs/guides/platform/backups)). Do not change another project's environment or deployment.
2. Test against a separate staging Supabase project first. For a fresh Comipro database, apply `supabase_schema.sql`. Existing deployments must confirm that the base schema is already installed rather than blindly rerunning it.
3. Apply, in order, only `database/migrations/20260722_platform_hardening.sql`, `database/migrations/20261013_recruitment.sql`, and `database/migrations/20261014_comipro_security_and_recruitment_media.sql`. Skip an already installed migration after checking its contents. NEVER apply the `20260723_crave_*` migrations to Comipro.
4. Set `NEXT_PUBLIC_SITE_URL` to the deployed origin, `NEXT_PUBLIC_SUPABASE_URL` to the project origin (not `/rest/v1/`), and `NEXT_PUBLIC_SUPABASE_ANON_KEY` to its publishable/anon key. Set `SUPABASE_SERVICE_ROLE_KEY` server-side only. The public journey/contact endpoints fail closed when server credentials are absent.
5. Configure both Redis REST variables for shared production rate limits. The bounded process-local fallback is for development, not distributed production protection. Configured Redis failures fail closed.
6. Configure Supabase email confirmation/recovery delivery and allowed callback URLs. Allow the deployed `/auth/callback`, `/reset-password`, and `/recruitment/reset-password` URLs required by your email/OAuth configuration. For cross-device password recovery, use the application's supported token-hash verification flow in the recovery email template; test it in a different browser, not only the browser that requested the email.
7. For recruitment account notices, set `EMAIL_PROVIDER=resend`, `RESEND_API_KEY`, `SMTP_FROM` to a verified sender, and the site/server credentials. Supabase Auth SMTP remains a separate configuration. The application does not send an email for each lead.
8. Sign in with an existing administrator at `/admin/login`, then open `/admin/recruitment`. The site cannot infer administrator status from ownership of the Vercel or Supabase account. The first admin must be provisioned by an authorized database operator; never grant admin through public signup metadata.
9. Set the real video, brand image, bilingual content, consent version, privacy text and contact information. The portal is unpublished by default. Publish only after membership verification and the referral workflow have passed staging checks.
10. Deploy the verified build to the existing Comipro Vercel project, then smoke-test signup, recovery, approval, referral, consent, attribution, notes, exports, saved services, support, orders and email delivery on the deployed origin.

Secrets previously shared in chats must be rotated before production use. Never commit `.env`, distribute service-role keys in a project ZIP, or place privileged keys in a `NEXT_PUBLIC_*` variable.

## Operations

- Referral sessions are opaque, hashed, HttpOnly cookies with a 24-hour lifetime. Attribution and the first interest are server-managed. Repeated submission of the same journey is idempotent. Duplicate phone numbers are flagged for review rather than silently discarded.
- Video progress is an estimate from the player, not proof that someone watched. The administrator controls the threshold and whether an accessible fallback is allowed when the player fails.
- Approval requires explicit verification and an audit note. Suspension removes member access to lead data; it does not delete existing leads. Shared content changes are audited.
- CSV output neutralizes spreadsheet formulas. Exports larger than 5,000 rows require narrower filters; they are not silently truncated.
- Account notices use a durable outbox, claimed jobs and provider idempotency keys. Retries use backoff with a maximum of five attempts. Account actions schedule processing; the administrator can process due jobs manually. A periodic background worker is not configured by this change.
- Grant realtime publication only to the required tables and verify RLS delivery with two different accounts before enabling live production refresh. Existing notification listeners do not by themselves configure Supabase publication.
- Establish an operator-owned retention schedule for expired journeys, audit records and lead data. Use authorized correction/deletion tools for privacy requests, not client-side bulk deletes. No automatic retention purge was deployed.
- Review privacy disclosures and any required Morocco notifications/cross-border transfer procedures with the responsible operator; code does not establish legal compliance ([CNDP notification process](https://www.cndp.ma/procedures-de-notification-process/), [international transfers](https://www.cndp.ma/transfert-de-donnees-a-letranger/)).
- Roll back the frontend to the recorded deployment if needed. Leave additive recruitment tables protected and preserve collected data. Test backup restoration in staging; do not reset the live database or remove unrelated projects.

## Verification

Run from this package directory:

```powershell
npm ci
npm run test
npm run typecheck
npm run lint
npm run build
npm audit --omit=dev --audit-level=moderate
# Start an existing production build on a free port, then in another terminal:
npm run start -- --port 3007
$env:BROWSER_TEST_URL='http://localhost:3007'
npm run test:browser
```

Install Playwright Chromium with `npx playwright install chromium` if needed, or point `BROWSER_EXECUTABLE` to an existing compatible Chromium executable.

Verified locally: 40 unit/database tests, including real PostgreSQL-compatible migration execution and RLS isolation; production compilation; and 11 browser checks covering French/Arabic desktop/mobile referral forms and existing public routes. Browser lead submission uses explicitly intercepted API fixtures to avoid writing live customer data. Real deployed authentication, SMTP, storage permissions, realtime publication, and multi-account administrator/member workflows still require staging integration tests.

## Remaining Limits

No production database migration or Vercel deployment was performed. This checkout contains only public Supabase configuration; server credentials and production adapters are absent. No administrator credentials were created or disclosed.

The account-mail adapter supports Resend, not arbitrary SMTP. Supabase Auth owns password hashing/session refresh and its own email configuration. Full legacy-site translation, invoice generation, production monitoring, automated retention and scheduled outbox processing are not completed by this implementation. Existing legacy image lint warnings remain. Production dependency audit is clean; the development dependency tree retains five high-severity transitive audit findings without a compatible fix in the selected framework version.

## Main Implementation Areas

- `src/lib/recruitment`: validation, server authorization/attribution, translated defaults and email worker.
- `src/app/api/recruitment`: journey, authentication, management, media and email endpoints.
- `src/components/recruitment`: public flow, member forms/dashboard and administrator workspace.
- `src/app/recruitment` and `src/app/admin/recruitment`: isolated route surfaces.
- `database/migrations/20261013_recruitment.sql`: recruitment schema, grants, RLS, RPCs and audit/outbox.
- `database/migrations/20261014_comipro_security_and_recruitment_media.sql`: corporate security/atomic workflows and media policies.
- `tests/recruitment.test.ts`, `tests/comipro-database.test.ts`, `tests/browser/recruitment-smoke.mjs`: repeatable verification.
