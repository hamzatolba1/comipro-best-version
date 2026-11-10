# Comipro Release - 2026-10-19

This is the current release record. Dated notes in the other audit reports describe earlier states.

## Published Version

- Website: https://comipro-best-version.vercel.app
- Administration: https://comipro-best-version.vercel.app/admin
- Administrator account: ettolbahamza2@gmail.com, using its existing password.
- Vercel project: comipros-projects/comipro-best-version
- Production deployment: dpl_44HZVRDYX7rwSchCLZVRwcvqVySq
- Immutable deployment: https://comipro-best-version-1uispsvap-comipros-projects.vercel.app
- Vercel promotion completed; the main domain's deployment ID was independently verified through the alias API.

The main domain is the public link to share. The immutable deployment URL can require Vercel authentication. Application login and admin role checks remain enforced.

## Release Repairs

- Added database-role-based admin/client workspace links in the header and both dashboards.
- Installed the missing recruitment module, then the missing saved-services, support, order-integrity, messaging, notification and media-storage functions.
- Restored the profile role/block guard trigger that was missing from the live database.
- Added missing service columns and notification-read permissions without resetting existing tables.
- Made the platform security migration repeatable for partially upgraded installations.
- Limited generated welcome-message length so a valid 5,000-character order brief can still create an order.
- Configured the existing sensitive server credential for Production and Preview, keeping its value private.
- Login/signup discover enabled OAuth providers. Google is enabled; disabled Apple sign-in is hidden. Social button labels support English, French and Arabic.

## Verification

- 55 unit and PostgreSQL integration tests passed, including role escalation denial, two-client message isolation, retry handling, recruitment privacy, upgrade repeatability and maximum-length briefs.
- Local production build passed. The final Vercel build compiled 170 routes and passed TypeScript.
- TypeScript check passed. ESLint had zero errors and ten existing image optimization warnings. Changed social-login files received a further focused lint check.
- Production dependency audit: zero known vulnerabilities.
- Local route audit: 66 routes checked, including protected-route redirects and the expected unknown-service 404.
- Responsive audit: 30 checks across 360, 390, 768, 1024 and 1440 pixels; no horizontal overflow or page exceptions in those checks.
- All 15 invalid, unauthenticated and cross-origin API checks passed against the published main domain without creating records.
- A live PostgreSQL transaction exercised profile creation and role protection, order creation/history, idempotent client/admin chat, saved services, support creation/reply and recruitment submission. It completed successfully and rolled back the fixtures. This tests database behavior under application roles, not a real password sign-in or WebSocket connection.
- The provider endpoint was verified on the Vercel production candidate and returned Google only.
- Published-site smoke checks passed: 16 public routes returned 200, seven protected destinations redirected to their correct login pages, security headers were present, and both 390/1440-pixel views loaded the logo with no overflow or page exceptions. The live login page showed Google only. Evidence is in `tests/browser/artifacts/release-results.json` and `production-home-390.png` / `production-home-1440.png` (ignored local artifacts).

## Outstanding Launch Requirements

The site is published for review and controlled use. It is not yet verified for an unrestricted public signup launch.

1. Configure custom SMTP in Supabase Authentication using a verified sending domain/provider. Supabase currently shows its built-in email-service warning; confirmations and recovery mail are limited. The owner confirmed that no external email provider is configured. No real recovery or signup email delivery was certified.
2. Recruitment account-notification emails need a verified Resend sender and server environment values (`EMAIL_PROVIDER`, `RESEND_API_KEY`, `SMTP_FROM`, `NEXT_PUBLIC_SITE_URL`). These are separate from Supabase Auth SMTP.
3. Complete owner-led acceptance of actual login, confirmation, password recovery, refresh/logout, and Google OAuth. Google is enabled, but provider consent and a completed live OAuth return were not exercised. Apple still requires Apple Developer configuration.
4. The referral/member recruitment journey remains in draft until genuine company videos, privacy/consent content and publication settings are supplied in admin. The public candidate form is a separate functioning database-backed module.
5. Shared Redis rate limiting and error monitoring are not configured. The current limiter falls back to per-instance memory; this does not provide a shared production-wide quota.

Remaining feature scope from the larger platform brief must not be represented as completed: typing indicators and direct chat-file uploads, downloadable tax invoices, a distinct protected owner/super-admin role, a full translation editor and translation coverage of every legacy screen. Billing currently displays manual cash/bank-transfer order states. Uploaded profile images are stored in the profile record rather than an optimized avatar bucket.

## Work on This Version

Open this existing Comipro repository. It is isolated from the other website projects. The source archive excludes real environment files, Vercel credentials, dependency folders and generated build output; `.env.example` lists configuration names only.

```powershell
npm ci
npm run dev -- --port 3007
```

Configure local values privately before using database-backed features. For later releases:

```powershell
npm test
npm run lint
npm run build
vercel deploy --prod --skip-domain --yes --scope comipros-projects
vercel promote <verified-deployment-id> --yes --scope comipros-projects
```

Inspect the target database before migrations. Never replay the base schema or the unrelated Crave migrations against this production project. The SQL smoke file creates disposable fixtures inside a transaction and ends with rollback; run only as the database owner after reviewing its account IDs.

Production credentials are managed privately in Vercel. No password was created, reset or included in the release package.
