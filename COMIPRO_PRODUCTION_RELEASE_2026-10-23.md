# Comipro Production Release - 23 October 2026

## Authorization and Destination

The user explicitly requested deployment of the final version and confirmed that
the Comipro database updates could be performed. Only the existing Comipro Vercel
project and Supabase project were changed. No other website/project was deployed.

- Public: https://comipro-best-version.vercel.app/
- Administration: https://comipro-best-version.vercel.app/admin
- Careers: https://comipro-best-version.vercel.app/recrutement
- Membership: https://comipro-best-version.vercel.app/recruitment
- Deployment: `dpl_DYwurdyciF9AoXqBEgj9HquvJuA6`
- Immutable build: https://comipro-best-version-j9rbd2dfr-comipros-projects.vercel.app
- Vercel project: `prj_rkLifcB6deIQcuAY0xYqMYp5Gtye`, `comipros-projects`.
- Supabase project: `tihmuyrhagttsmkkzgjy`.

## Released Changes

The tested local careers/membership separation and prior compatible portal/email
foundations are now deployed. See `COMIPRO_WORKFLOW_SEPARATION_2026-10-23.md` for
implementation details and explicitly unfinished broader platform work.

The Vercel build ran with existing Production environment variables. It compiled,
typechecked and generated 177 routes successfully. The release was first uploaded
with `--prod --skip-domain`, checked, then promoted. The main public alias was
verified to point at this deployment. Deployment protection and application Auth
were not disabled. The upload inventory excluded real environment files and
generated browser artifacts; only an empty artifacts directory was listed.

No Git commit/push, account creation/deletion, role assignment, password change,
email send or customer form submission was performed for this deployment.

## Database Release and Preservation

Before changing schema, a local schema/functions/policies/constraints/settings
snapshot was exported to the ignored file
`tests/browser/artifacts/pre-release-schema-20261023.csv`. This is a targeted
rollback reference, not a full database or Auth backup. The dashboard reported no
scheduled backups; no paid backup plan was enabled.

The three local migration files were applied in dependency order:

1. `20261023_opportunities_portal.sql`
2. `20261023_recruitment_email_delivery.sql`
3. `20261023_workflow_separation.sql`

`scripts/prepare-workflow-release.mjs` mechanically bundles those exact files into
one transaction with lock/statement timeouts, a shared advisory lock, migration
SHA-256 receipts and preservation assertions. First, the same bundle ran to
completion with ROLLBACK (`preflight_ok`). Then the apply transaction committed
(`apply_ok`). Receipts are stored in the existing `platform_migration_log` pattern,
not claimed as Supabase CLI migration history. The existing database used manual
migrations and had no `supabase_migrations.schema_migrations` table.

Fingerprints verified existing profiles, orders, memberships, career applications
and prospects were unchanged, excluding the added/default career language field.
Baseline and post-release counts: 7 profiles, 4 orders, 3 career applications,
1 membership, 1 active Super Admin. Settings gained explicit closed/manual-review
portal defaults; the email migration adds honest legacy delivery states. No
unrelated restaurant migrations were run.

## Verification

- Previous final local validation: 95 automated tests passed, TypeScript passed,
  build passed, lint had 0 errors and 10 existing image optimization warnings.
- Vercel Production build: READY, Next 16.4.3, 177 generated routes.
- Staged deployment: health, anonymous own-membership snapshot and configured
  portal-settings APIs responded successfully through protected Vercel access.
- Read-only production SQL role assertions passed: existing owner is still
  Super Admin with both workflow capabilities; existing career reviewer has no
  broad/member staff permission or cross-user member/prospect visibility;
  anonymous users cannot read private candidatures. These checks rolled back.
  The script is `tests/workflow-release-readonly.sql`.
- Public live browser smoke: 16 public routes returned 200, 7 private routes
  redirected to the correct login, provider API returned enabled Google only,
  official logos loaded, no horizontal overflow or browser JS errors at 390/1440px.
- Live negative API smoke: all 15 malformed, unauthenticated and cross-origin
  requests rejected without creating records.
- New workflow APIs on the main public alias: membership snapshot 200 with no
  anonymous PII; configured portal settings 200; permissions API 401 anonymously.
- Live workflow checks: all four careers/privacy/member-intro/register pages
  returned 200 without overflow in French at 320px and Arabic at 390px. French
  desktop careers/privacy also passed. A network-idle wait timed out on the
  desktop membership intro; a fresh DOM-ready rerun verified both member pages
  returned 200, rendered the French headings and fit 1440px without page errors.
- A bounded Vercel 5xx request-log query for this deployment returned no logs.
  This is a post-release observation, not continuous monitoring or an uptime SLA.
- No fresh password login or external signup/recovery email delivery is claimed
  by these read-only checks.

## Remaining Conditions

- Membership intake is intentionally CLOSED with manual approval required. It
  was not silently opened as part of deployment. A verified privacy contact and
  owner-approved intake settings are still needed before accepting new members.
- Vercel currently has the three Supabase environment variables only. A verified
  email provider, sender and separate Supabase Auth SMTP still need configuration.
  Built-in Auth email limits remain; public deployment does not resolve them.
- Apple login is not enabled. Google is the currently enabled social provider.
- Shared multi-instance rate limiting, continuous monitoring, outbox scheduling,
  broader unfinished opportunities CMS/private-resource UI and the mobile admin
  drawer remain follow-up work. Do not advertise every historical requirement as
  complete or claim this is a fully certified enterprise platform.

## Recovery

The previous known production deployment is
`dpl_6xHX7EywgmHkD4eHMKuk1Ykxzsdw`. Do not assume a Vercel rollback reverses schema.
Review code/database compatibility first; prefer a forward fix. Preserve the
targeted snapshot and source migrations. Never drop customer tables, disable RLS,
reset passwords or run unrelated migrations to recover access.

Release logs, screenshots and generated SQL remain in ignored
`tests/browser/artifacts/`; no server secrets were printed or committed.
