# COMIPRO Pause and Resume Checkpoint

Checkpoint date: **2026-10-23, Africa/Casablanca**.
Status: **RESUMED BY THE USER ON 2026-10-23. LOCAL DEVELOPMENT; NOT PROJECT COMPLETION.**

Latest update: **user-authorized production deployment completed on 23 October**.
See Section 16 and `COMIPRO_PRODUCTION_RELEASE_2026-10-23.md`. Earlier local-only
statements below are historical; no claim that the entire backlog is completed.

Resume verification: branch/HEAD, dirty path inventory and the 278-file source digest
exactly matched this checkpoint. No intervening source changes were detected.
The original pause record below is retained for history. See Section 14 for current
work and validation. The latest resume instructions prohibit deployment/publishing
without authorization; no production changes have been made in this resumed pass.

Read this file first on resumption. Inspect actual files and Git state before
continuing. Do not deploy, push, commit, reset, stash or change branches merely to
prepare a resume. Preserve both incomplete work and previously deployed repairs.

## 1. Project Overview

- Workspace selected in Codex:
  `C:/Users/ThinkPad/OneDrive/Desktop/comipro-best-version`.
- **Actual package/repository root and command working directory:**
  `C:/Users/ThinkPad/OneDrive/Desktop/comipro-best-version/comipro-best-version`.
- This handoff is in that actual package root, not its parent workspace directory.
- Existing COMIPRO services marketplace, client portal, corporate candidatures,
  referral/membership portal, admin operations and Supabase backend. Do not rebuild.
- Next.js 16.4 App Router, React 19.2, TypeScript, Tailwind 4, Framer Motion, Lucide,
  Supabase Auth/PostgreSQL/Storage/Realtime; Zod validation; PGlite and Playwright.
- Node 22.14 was used for the recorded commands. Shell: PowerShell.
- Keep the official logo, premium dark/green identity, responsive layouts and
  French/Arabic/RTL. Existing English support must not be broken.

## 2. Main Objectives and Requirements

Current implementation brief:
`C:/Users/ThinkPad/Downloads/COMIPRO — COMPLETE PLATFORM REPAIR, OPPORTUNITIES PORTAL, ADMIN SYSTEM & PRODUCTION DEPLOYMENT.txt`.

It requests real frontend/backend/database work, tests and deployment, including:

- Repair generic errors in the outgoing account-email section and the closed
  opportunities portal. Determine causes rather than hiding messages.
- Complete public opportunities, membership applications, decisions, verified
  activation, own-account status and approved-member experience.
- Persistent portal opening, intake, registration, maintenance and manual-approval
  controls. Enforce closure in APIs and database/Auth entry points.
- Published public/member-only opportunities, announcements, products and resources;
  protect private downloads. No invented company claims, statistics or returns.
- Separate application status, membership approval, Auth verification and email
  delivery. Missing email configuration must not destroy applications.
- Granular delegated admin capabilities, secure pages/APIs/RLS, revocation, audit,
  health/configuration diagnostics and final-owner protection.
- Correct mobile navigation and layouts at 320/375/390/430px, French and Arabic.
- Repeatable migrations, data preservation, truthful validation, regression tests
  and verified deployment through the existing Vercel project.

Historical instruction at checkpoint creation: create this checkpoint and **stop**.
Pause request document:
`C:/Users/ThinkPad/Downloads/I need to pause work on this project because I am leaving and will continue later..txt`.

## 3. Completed Tasks

### Previously completed, deployed release: 22 October

Authoritative evidence: `COMIPRO_RECRUITMENT_RELEASE_2026-10-22.md`.

- Candidatures now open by default in Recruitment; memberships/referrals remain
  separate. Search, history, status/notes and reliable refresh were repaired.
- Four existing roles: `client`, `recruitment_manager`, `admin`, `super_admin`.
  Managers are recruitment-only, with explicit optional write access.
- Super Admin grants/revocations, expected-state conflict checks, audit and last
  active Super Admin protection were implemented and tested.
- The existing confirmed `ettolbahamza2@gmail.com` account was promoted to Super
  Admin. Its password was not changed; no password is available in this checkpoint.
- Contact persistence/admin inbox, honest loading/error states, order analytics,
  workspace switching and operational repairs were included.
- Recorded validation: 68 automated tests passed; TypeScript, build and lint
  passed (10 existing image warnings). Real disposable-user login, application,
  permissions, orders/messages/support/contact, production login/logout and cleanup
  passed. Public and negative-API smoke tests passed.
- The original candidature remained intact; test accounts/records were cleaned.
  Those are **historical verified results**, not a fresh database inspection today.

### Completed in the new, unfinished 23 October pass

- Read the new brief, inspected existing architecture and relevant installed
  Next.js route documentation, and wrote `COMIPRO_PORTAL_AUDIT_2026-10-23.md`.
- Traced the current email queue UI to its outgoing sender and generic `setup`
  error. Traced the portal page to an unconditional error branch and publication
  coupling. Identified missing server/DB closure checks in legacy registration.
- Added initial capability helpers, portal schemas, a substantial draft migration,
  new server helpers and three API route modules. These are **partial local work**.
- Added and ran the initial focused PostgreSQL/domain tests. One public-policy
  subtest failed; its source fix was written but has not been rerun.
- Installed `svix` and `file-type` for planned signed webhooks and binary upload
  validation. Installation completed; neither is used by the new implementation yet.
- No new production migration, deployment, push, role grant, account creation,
  portal opening or email send was performed in this pass.

## 4. Current Project State

### Git, verified at pause

- Branch: `main`.
- HEAD: `c851625` - `Document GitHub upload and Vercel authorization requirement`.
- Origin is configured for `github.com/hamzatolba1/comipro-best-version.git`.
  No fetch/push or remote synchronization check was performed for this checkpoint.
- Before creating this file: **60 modified tracked files, 2 tracked deletions,
  67 untracked files, 0 staged entries**. This handoff adds one untracked file.
- Most changes predate this pass and include code already deployed on 22 October.
  Dirty does not mean disposable. Do not revert them to HEAD.
- The two tracked deletions are recruitment pages moved to another route group;
  replacement pages exist and public URLs remain unchanged.

### Last verified deployment, not changed in this pass

- Public: https://comipro-best-version.vercel.app/
- Admin: https://comipro-best-version.vercel.app/admin
- Deployment: `dpl_6xHX7EywgmHkD4eHMKuk1Ykxzsdw`.
- Immutable URL: https://comipro-best-version-ko5ue2baw-comipros-projects.vercel.app
  (deployment protection was retained).
- Local `.vercel/project.json` identity was checked during the pause inspection:
  project `comipro-best-version`, ID `prj_rkLifcB6deIQcuAY0xYqMYp5Gtye`,
  team `team_luDzcacDYbO1ts0yabH4NoCr` / scope `comipros-projects`.
- The new brief's `705wloqlx` preview is an **old protected preview**, not the latest
  public release. Do not promote it or overwrite an unrelated Vercel project.
- Production Supabase project reference: `tihmuyrhagttsmkkzgjy`. The user previously
  explicitly chose to share this production database with Preview; Preview is not
  isolated staging. Never touch the separate Crave/Piscine projects.

### Processes and preservation

- Focused test command/session `66477` finished with exit 1 before the pause.
- Dependency install/session `8798` finished with exit 0; completion was collected
  during checkpoint inspection. It is not still installing.
- A read-only process check found no matching opportunities-test or this dependency
  install Node process. No development server was launched in this new pass.
- No commit, branch switch, stash, reset, revert, deployment, merge or push was made
  for the checkpoint. Unrelated existing processes were not terminated.
- Source-integrity snapshot before writing this document: 278 Git-listed existing
  files, excluding `.env*` and this handoff. Aggregate SHA-256:
  `7C3FA6409CA13B60206A48190535779B5EDE354A2BB39BFD205229E159446D5A`.
  This is an integrity check, not a security certification or a secret backup.

## 5. Exact Last Working Point

The last development edit was one `apply_patch` that:

1. Added `portal_member_access()` and changed the draft content/storage policies
   to call it, fixing the focused test's anonymous EXECUTE-permission failure.
2. Created `src/lib/opportunities/server.ts`.
3. Created `/api/opportunities/applications`, `/settings` and `/content` routes.

**No tests, typecheck, lint or build were run after that patch.**

The intended next code task, not started, was durable email delivery integration:
immutable job snapshots, safe retries, provider acceptance versus delivery,
signature-verified webhooks, queue/configuration diagnostics and localized UI.
Before that work, rerun the focused tests and inspect the newly reported dependency
vulnerabilities. The current migration must not be applied/deployed as complete.

## 6. Files Changed and Their Purpose

### New in the unfinished opportunities pass

| File, relative to actual package root | Purpose / state |
| --- | --- |
| `COMIPRO_PORTAL_AUDIT_2026-10-23.md` | Initial findings, priorities and safety boundaries. |
| `database/migrations/20261023_opportunities_portal.sql` | Draft capabilities, portal settings guard, applications/history/claim, content/storage RLS and bounded email claiming. Local only. |
| `src/lib/auth/permissions.ts` | Capability names, role mapping and admin-path mapping. Not yet wired across existing admin enforcement. |
| `src/lib/opportunities/domain.ts` | Portal configuration, public application/review/content schemas. |
| `src/lib/opportunities/server.ts` | Cached portal load, capability guard, private replies and safe database error mapping. Unvalidated after last edit. |
| `src/app/api/opportunities/applications/route.ts` | Submit/status/claim and staff list/detail/review. No frontend connects to it yet. |
| `src/app/api/opportunities/content/route.ts` | Audience-scoped published/admin content and capability-guarded save. No editor/feed UI yet. |
| `src/app/api/opportunities/settings/route.ts` | Public safe configuration read and guarded expected-revision save. No settings UI yet. |
| `tests/opportunities.test.ts` | New PGlite/domain lifecycle and permission tests; last run failed as described below. |
| `package.json`, `package-lock.json` | Added `file-type` `^22.2.0` and `svix` `^2.8.0`; lock diff +153/-2 lines. Preserve pending security review. |

`SESSION_HANDOFF.md` itself is the only new documentation edit for the pause.

### Existing dirty work to preserve

Group purposes: auth/role/session and navigation repairs; isolated recruitment route
group; admin/client operations, messaging/CRM/contact inbox; safe request schemas;
database integrity/realtime migrations; release reports and regression tests.
See the 22 October report for their implementation details. Full pre-checkpoint
Git inventory follows (`M` modified, `D` moved/deleted path, `??` untracked).

```text
 M README.md
 M database/migrations/20261014_comipro_security_and_recruitment_media.sql
 M docs/LOGO_AND_PUBLIC_RECRUITMENT.md
 M next.config.ts
 M package-lock.json
 M package.json
 M src/app/admin/(panel)/analytics/page.tsx
 M src/app/admin/(panel)/email-logs/page.tsx
 M src/app/admin/(panel)/layout.tsx
 M src/app/admin/(panel)/notifications/page.tsx
 M src/app/admin/(panel)/orders/page.tsx
 M src/app/admin/(panel)/page.tsx
 D src/app/admin/(panel)/recruitment/applications/page.tsx
 D src/app/admin/(panel)/recruitment/page.tsx
 M src/app/admin/(panel)/services/page.tsx
 M src/app/admin/(panel)/support/page.tsx
 M src/app/admin/(panel)/uploads/page.tsx
 M src/app/admin/(panel)/users/page.tsx
 M src/app/admin/login/page.tsx
 M src/app/api/admin/orders/route.ts
 M src/app/api/admin/services/route.ts
 M src/app/api/admin/users/route.ts
 M src/app/api/contact/route.ts
 M src/app/api/health/route.ts
 M src/app/api/orders/route.ts
 M src/app/api/recruitment/applications/route.ts
 M src/app/api/recruitment/email/route.ts
 M src/app/api/recruitment/manage/route.ts
 M src/app/api/recruitment/media/route.ts
 M src/app/api/saved-services/route.ts
 M src/app/api/support-tickets/route.ts
 M src/app/api/track-order/route.ts
 M src/app/dashboard/layout.tsx
 M src/app/dashboard/messages/page.tsx
 M src/app/dashboard/notifications/page.tsx
 M src/app/dashboard/orders/page.tsx
 M src/app/dashboard/profile/page.tsx
 M src/app/layout.tsx
 M src/app/login/page.tsx
 M src/app/page.tsx
 M src/app/reset-password/page.tsx
 M src/app/track-order/page.tsx
 M src/components/admin/admin-orders-manager.tsx
 M src/components/admin/admin-services-manager.tsx
 M src/components/admin/admin-shell.tsx
 M src/components/admin/admin-users-manager.tsx
 M src/components/auth-provider.tsx
 M src/components/auth/social-auth-buttons.tsx
 M src/components/contact/contact-form.tsx
 M src/components/layout/header.tsx
 M src/components/recruitment/admin.tsx
 M src/components/recruitment/candidate-workspace.tsx
 M src/components/recruitment/dashboard.tsx
 M src/components/services/order-booking.tsx
 M src/components/services/service-marketplace.tsx
 M src/lib/auth/server.ts
 M src/lib/orders/status.ts
 M src/lib/recruitment/server.ts
 M src/lib/security/request-guards.ts
 M src/lib/supabase/client.ts
 M src/lib/supabase/middleware.ts
 M tests/comipro-database.test.ts
?? COMIPRO_AUDIT_REPORT.md
?? COMIPRO_DATABASE_CHANGES.md
?? COMIPRO_DEPLOYMENT_REPORT.md
?? COMIPRO_FIX_REPORT.md
?? COMIPRO_PORTAL_AUDIT_2026-10-23.md
?? COMIPRO_RECRUITMENT_RELEASE_2026-10-22.md
?? COMIPRO_RELEASE_2026-10-19.md
?? COMIPRO_TEST_REPORT.md
?? database/migrations/20261018_order_integrity.sql
?? database/migrations/20261018_realtime_operations.sql
?? database/migrations/20261018_recruitment_module_access.sql
?? database/migrations/20261018_release_alignment.sql
?? database/migrations/20261019_owner_bootstrap.sql
?? database/migrations/20261019_public_form_operations.sql
?? database/migrations/20261019_recruitment_rbac.sql
?? database/migrations/20261023_opportunities_portal.sql
?? docs/recruitment-permissions.md
?? src/app/admin/(panel)/customers/[id]/page.tsx
?? src/app/admin/(panel)/customers/page.tsx
?? src/app/admin/(panel)/error.tsx
?? src/app/admin/(panel)/loading.tsx
?? src/app/admin/(panel)/messages/page.tsx
?? src/app/admin/(recruitment)/error.tsx
?? src/app/admin/(recruitment)/layout.tsx
?? src/app/admin/(recruitment)/loading.tsx
?? src/app/admin/(recruitment)/recruitment/applications/page.tsx
?? src/app/admin/(recruitment)/recruitment/page.tsx
?? src/app/api/admin/contacts/route.ts
?? src/app/api/admin/customers/route.ts
?? src/app/api/auth/providers/route.ts
?? src/app/api/messages/route.ts
?? src/app/api/opportunities/applications/route.ts
?? src/app/api/opportunities/content/route.ts
?? src/app/api/opportunities/settings/route.ts
?? src/app/dashboard/error.tsx
?? src/app/dashboard/loading.tsx
?? src/components/admin/contact-inbox.tsx
?? src/components/admin/customer-workspace.tsx
?? src/components/admin/live-admin-refresh.tsx
?? src/components/auth/workspace-switch.tsx
?? src/components/dashboard/order-history.tsx
?? src/components/messages/order-inbox.tsx
?? src/components/ui/operations-skeleton.tsx
?? src/components/ui/request-error.tsx
?? src/i18n/operations.ts
?? src/lib/auth/permissions.ts
?? src/lib/auth/public-config.ts
?? src/lib/auth/roles.ts
?? src/lib/messages.ts
?? src/lib/opportunities/domain.ts
?? src/lib/opportunities/server.ts
?? src/lib/realtime/use-realtime-refresh.ts
?? src/lib/security/json-body.ts
?? src/lib/server/query.ts
?? src/lib/validation/operations.ts
?? src/lib/validation/requests.ts
?? tests/browser/api-negative-smoke.mjs
?? tests/browser/audit-smoke.mjs
?? tests/browser/operations-smoke.mjs
?? tests/browser/recruitment-live.mjs
?? tests/browser/release-smoke.mjs
?? tests/browser/workspace-switch-smoke.mjs
?? tests/live-database-smoke.sql
?? tests/operations.test.ts
?? tests/opportunities.test.ts
?? tests/recruitment-rbac.test.ts
?? tests/request-validation.test.ts
```

## 7. Pending Tasks - Prioritized

1. **Validate the current local foundation.** Inspect dependency advisories first;
   rerun the focused portal test after its policy fix, then TypeScript/lint and
   existing regressions. Fix problems deliberately, never `npm audit fix --force`
   blindly. Do not apply the current draft to production yet.
2. **Finish compatible email operations.** Outbox browsing/filtering/pagination,
   explicit missing variable names, immutable send payloads, bounded idempotent
   retries, acceptance/delivery distinction, signed webhooks and safe errors.
   Preserve saved applications if email fails. Keep Auth mail under Supabase.
3. **Finish public/member portal UI.** Real landing/feed, application form, secure
   fragment-token status page, verified claim/activation, account state feedback,
   member content/resources/profile/notifications and working navigation.
4. **Connect administrative operations.** Membership application list/detail/review,
   actual portal configuration, content publishing/archive/editor/uploads, separate
   account approvals and email jobs, audit and health views.
5. **Complete granular permissions end to end.** Existing general admin guards,
   policies and security-definer RPCs still need capability-specific enforcement;
   wire account grant UI/API, auth refresh and permission-aware navigation.
6. **Fix mobile/locale UX.** Replace clipped horizontal admin navigation with an
   accessible drawer/search, resolve header overlap, localize new/affected screens
   and test French/Arabic at all requested widths and on desktop.
7. **Integration and deployment.** Inspect actual backend/provider configuration;
   obtain any needed per-action approvals; use disposable marked records with
   cleanup, test closure/reopening without touching customer records, run full
   checks, apply compatible migrations in the right order, deploy candidate,
   verify/promote and repeat production smoke tests. Deliver a truthful new report.

## 8. Known Bugs and Blockers

- **Dependency warning:** the completed install reported **6 vulnerabilities: 5 high,
  1 critical** across its audit. Exact advisories, affected dependency paths and
  production/development scope were not inspected. Do not attribute them to a
  particular package without checking. The old release's zero-production-audit
  result does not certify this changed lockfile. This is a deployment gate.
- Last focused test failed with `permission denied for function recruitment_active`
  for anonymous public-content reads. The draft now uses the safe no-argument
  `portal_member_access()` helper, granted to anon/authenticated; **fix unverified**.
  Do not grant anonymous callers arbitrary-user private membership lookups.
- **Email compatibility:** the draft adds application-targeted jobs with nullable
  `member_id`; the existing `src/lib/recruitment/email.ts` assumes every job has a
  member. Update the sender before applying the new migration. The outgoing email
  tab still has the generic setup error/no queue listing; its repair is unfinished.
- The existing `settingsSchema.strict()` and `loadSettings()`/ContentEditor must be
  reconciled with new `content.portal`. Otherwise an unknown nested portal field
  can make legacy content saves fail, or a naive replacement can discard settings.
- `permissions.ts`/`account_permissions` secure the new portal paths but are **not
  yet a complete replacement for general admin authorization**. Old `is_admin`,
  general table policies and security-definer RPCs can still give ordinary admins
  broad access. Do not claim the requested granular RBAC is finished.
- The draft allows missing existing membership numbers for approved new applicants;
  update the old `Member` type/UI assumptions (`membership_number` was a string)
  and distinguish an application reference from a verified business number.
- New APIs were added after the only focused test run. Their typing, error-code
  handling (including oversized/malformed JSON), settings revisions, storage and
  PostgREST query syntax remain to be checked. The old global API patterns remain
  available; prefer shared existing request/error helpers.
- New portal frontend, applicant additional-information response workflow, private
  download/upload endpoints, new email templates/webhook/diagnostics and mobile
  drawer are not implemented. Do not mistake discussed designs for completed files.
- Last release confirmed no verified email provider, no shared Redis rate-limit
  configuration and no external error-monitoring DSN. Recheck metadata safely on
  resume. SMTP delivery cannot be truthfully certified without a verified provider.
- Portal opening, privacy wording/contact, publication content and business rules
  require the authorized owner's decision. Do not invent facts or hardcode open.

## 9. Testing and Validation Status

### Actually executed for the new work

Command: `node --experimental-strip-types --test tests/opportunities.test.ts`.

Result: **exit 1**. TAP reported 10 tests, 8 passed, 2 failed. This represents one
failed nested subtest plus its failed parent, not two independent defects.

Passed subtests covered closed registration/API/Auth bypass rejection, restricted
portal opening/audit, persisted/idempotent applications, client/manager write
boundaries, approved verified matching identity claim, maintenance behaviour and
revocable grants/repeat-migration safety. The public/draft/private-content isolation
subtest failed on helper EXECUTE permission before completing all its assertions.

The latest policy/helper/API patch was written after that run. It has **not** been
rerun. No full `npm test`, current TypeScript, lint, build, browser, upload, webhook
or production acceptance test has validated the new changes.

`npm install svix file-type` finished: 12 packages added, 421 audited, exit 0, with
the 6 vulnerability warning above. No automatic audit fixes were run.

### Historical baseline only

The 22 October report contains 68 passing tests, build/typecheck/lint, 7 workspace
fixtures, 16 public routes/7 redirects, 15 negative API checks, real signed-in
journeys and fixture cleanup. Do not reuse those results as certification of today's
new migration, APIs, dependencies or unfinished UI.

## 10. Technical Decisions and Constraints

- Reuse Supabase Auth; do not introduce another password/session system. No new
  admin signup. Ignore editable user metadata as a privilege authority.
- Keep corporate `/recrutement` candidatures, existing `/recruitment` referral
  memberships and new opportunities membership applications distinct. Public
  applications must persist without requiring successful Auth email delivery.
- New application access uses a random 64-hex-character secret token; store only
  its SHA-256 hash. UI is planned to put the token in a URL fragment, never a query
  string/log. Public status RPC returns a minimal safe view, not internal notes or
  applicants' email. A UUID reference alone must never authorize access.
- Membership claim requires an approved application, verified matching Auth email,
  enabled profile and allowed registration. It activates membership, **not** an
  admin role. Respect manual approval; do not bypass it just to make a test pass.
- Intake closure and activation are separate: `portal_accepts_applications()` checks
  open/intake/no maintenance; registration helper checks open/registration/no
  maintenance. Legacy new registration requires both; claiming an already-approved
  application uses the registration helper. Preserve this distinction deliberately.
- Portal settings are nested in existing `recruitment_settings.content.portal`.
  Referral `published`/video settings remain separate. The draft defaults the new
  portal closed, not automatically public.
- `account_permissions` is separate from profiles; new admin grants start narrow.
  A private migration marker seeds legacy operational grants only once. Preserve
  this repeat-migration protection; rerunning must not silently regrant broad access.
- New private `portal-resources` bucket is intended for <=10 MiB PDF/PNG/JPEG/WebP/
  ZIP resources. Use authenticated short-lived download authorization, binary MIME
  validation and no executable/HTML uploads. These endpoints remain to be built.
- Current email worker uses Resend REST with job-based idempotency keys. Planned
  retries must keep payload/recipient stable and stop before the provider key's
  retention window expires; distinguish acceptance from confirmed delivery. Planned
  Svix verification must validate raw bytes, signature timestamp and event replay.
- Shared `phoneSchema` currently lives in recruitment domain; opportunities domain
  imports it. Avoid a circular import if extending the old settings schema.
- Installed Next.js docs in `node_modules/next/dist/docs/` must be read before
  modifying unfamiliar Next 16 APIs, per `AGENTS.md`.
- Use `apply_patch` for manual edits. Preserve user changes; no broad refactor,
  destructive migration, table reset, RLS disablement or unrelated project changes.

### Configuration and access, names only

Established required keys: `NEXT_PUBLIC_SUPABASE_URL`,
`NEXT_PUBLIC_SUPABASE_ANON_KEY`, server-only `SUPABASE_SERVICE_ROLE_KEY`.
Other relevant names: `NEXT_PUBLIC_SITE_URL`, `EMAIL_PROVIDER`, `RESEND_API_KEY`,
`SMTP_FROM`, planned `RESEND_WEBHOOK_SECRET`, `RATE_LIMIT_REDIS_REST_URL`,
`RATE_LIMIT_REDIS_REST_TOKEN`, `ERROR_MONITORING_DSN`.
Supabase Auth confirmation/recovery SMTP is configured in Supabase, not by merely
setting the app's SMTP-named environment variables. Do not copy secrets into chat,
reports, source, screenshots or ZIPs. Do not reuse leaked credentials from history.

Previous Vercel CLI authentication and Supabase browser access must be rechecked;
do not assume tokens, sessions, browser tabs or test process IDs survive a resume.
Use the documented browser/CLI tools, and obtain necessary action-time approval for
permission changes/live fixtures. Do not reset the real owner's password.

## 11. Immediate Next Steps

**Only after the user explicitly resumes development:**

1. Read this handoff and the latest brief; run read-only Git inspection and compare
   the actual state. Verify the working directory is the nested package root.
2. Inspect the install's vulnerability report without automatically fixing/upgrading
   anything; establish affected production/development paths and a controlled fix.
3. Rerun the focused opportunities test to validate the new helper fix, then run
   `npm run typecheck` to expose errors in the newly added APIs.
4. Complete the compatible email outbox/diagnostics foundation, then wire the portal
   screens and capability enforcement as prioritized above. Preserve source that
   already implements valid pieces instead of starting again.

Do none of those development commands during this pause.

## 12. Detailed Resume Instructions

1. Start with `SESSION_HANDOFF.md` in the actual package root. Read
   `COMIPRO_PORTAL_AUDIT_2026-10-23.md` for source findings and
   `COMIPRO_RECRUITMENT_RELEASE_2026-10-22.md` for the verified production baseline.
2. Inspect branch/HEAD/status and relevant diffs, including the untracked new files.
   Compare to Section 6. Accommodate later user edits; do not reset to this snapshot.
3. Inspect `database/migrations/20261023_opportunities_portal.sql`,
   `tests/opportunities.test.ts`, `src/lib/opportunities/*`, the three new API routes,
   the existing recruitment sender/settings/Auth/visitor/admin components and
   current package files. The newest work is not in the last deployed bundle.
4. Re-establish test/runtime availability and resolve the precise validation and
   compatibility issues recorded above. Do not repeat the already completed owner
   promotion or prior release fixture creation just to rediscover context.
5. Maintain truthful, localized errors; preserve existing data and separate lifecycle
   stages. Complete APIs and database authorization before declaring the UI secure.
6. Before live work, confirm project identity, current schema/configuration and
   permissions without printing secrets. Approval to share production with Preview
   does not turn it into disposable staging. Obtain specific approvals as needed.
7. Test incrementally with real database rules, then browser flows and negative
   requests. Fixtures and screenshots are not proof of real delivery/sign-in unless
   they actually use the configured backend. Finish fixture cleanup before stopping.
8. Only when compatible and verified, deploy through the established project.
   Preserve the public domain and deployment protection. Do not promote an old
   preview. Verify actual alias/build/runtime status and report remaining gaps.

Existing historical source ZIP:
`C:/Users/ThinkPad/OneDrive/Desktop/COMIPRO-Final-2026-10-22-Verified.zip`.
It predates this new portal work and **is not this pause checkpoint**. Do not unzip
it over the current worktree or replace its files without explicit authorization.

## 13. RESUME CHECKLIST

- [x] User explicitly resumed work on 23 October.
- [x] Read this file first; verified nested package root, branch, dirty tree and digest.
- [x] Preserved existing source, untracked files, moved routes and previous fixes.
- [x] Inspected fresh audit; Next 16.4.0 was affected; patched locally to 16.4.3.
- [x] Validated public-policy helper and portal APIs with PostgreSQL tests/typecheck.
- [x] Fixed outbox compatibility and referral settings preservation locally; migrations not applied live.
- [ ] Finish frontend/member/admin/locale/mobile and granular server/RLS enforcement.
- [ ] Configure/diagnose external email and rate limiting honestly; no fake delivery.
- [ ] Run current full tests, typecheck, lint, build and requested browser acceptance.
- [ ] Confirm live target and necessary approvals; preserve all real customer data.
- [ ] Deploy and verify only after safe compatibility and acceptance gates pass.
- [ ] Record results, cleanup and remaining limitations; update this handoff as needed.

The pause ended on the user's explicit resume request. Continue from the current
Section 14 state, not from the historical last edit in Section 5.

Latest task supersedes Section 14's next feature priority: see Section 15 for the
23 October Careers / Membership separation request and current implementation.

## 14. Resumed Development - 23 October

### Implemented locally, not deployed

- Fixed an extra closing parenthesis in the private resource SELECT policy; focused
  portal tests now complete, including visitor/private/draft isolation.
- Updated Next and eslint-config-next to 16.4.3 after checking the current npm audit
  and upstream security advisories. Install reports zero vulnerabilities; production
  audit and build verification are being collected separately.
- Added shared portal request-error handling to retain 400/413/415 distinctions.
- Fixed legacy referral settings saves: load excludes the nested portal field;
  `save_referral_configuration` merges the current portal configuration under lock.
  Browser-supplied portal configuration is rejected, not silently overwritten.
- Corrected nullable member-number typing/display without fabricating a number.
- Added `20261023_recruitment_email_delivery.sql` after the portal migration:
  immutable semantic snapshots, frozen provider bodies, service-only claiming/
  preparation/completion, five attempts within 23 hours, lease/attempt checks,
  recipient-change cancellation, capability-scoped safe queue column reads,
  audited bounded manual retry, deduplicated minimal provider-event records and
  out-of-order/early-webhook reconciliation. Legacy ambiguous sends are quarantined,
  not automatically resent. Historical accepted sends without provider tracking
  retain sent status with delivery unconfirmed, never "not submitted" or falsely
  delivered. Both migrations remain LOCAL ONLY.
- Replaced the sender to handle member AND public-application jobs; provider
  acceptance now requires a valid provider ID and is not called delivery.
- Added GET/filter/search/page and PATCH/retry for `/api/recruitment/email`;
  diagnostics list only missing/invalid environment variable NAMES.
- Added raw-body size-bounded, timestamp/signature-verified Svix Resend webhook
  `/api/webhooks/resend`; no browser role or unsigned status updates are accepted.
  Svix 2.8 verifies without returning parsed JSON, so parsing occurs only after
  verification. A test caught this version-specific difference and it was fixed.
- Added EN/FR/AR responsive `EmailQueue`, wired into existing RecruitmentAdmin,
  replacing its generic send-only button. Clear worker/delivery states, real API
  list, configuration gaps, search, filters, pagination, retries, loading/empty/
  error and refresh states. No email bodies/recipient addresses are exposed there.
- Added email-domain/provider/webhook tests and extended actual PostgreSQL portal
  migration tests. Added an isolated local component browser harness, with mocked
  API responses and no application auth bypass; it is not proof of live delivery.

### Final validation for this resumed session

- Current `npm test`: **85 passed, 0 failed**, including the new five-attempt
  exhaustion, denied manager retry, expired window, historical untracked sends and
  repeat-migration assertions. Final rerun completed with exit 0.
- Focused portal/email/request regression: **21 passed, 0 failed**.
- `npm run typecheck`: passed, including the isolated component harness.
- `npm run lint`: passed with **10 existing image warnings**, no errors. Focused
  UI lint caught render-time Date.now; observation time now updates after a
  successful fetch, not during render.
- `npm run build`: passed with **Next 16.4.3**, 175 generated pages; new API routes
  included. Current full and production-only npm audits each report **0** findings.
- `node tests/browser/email-queue-smoke.mjs`: **10 configurations passed**, French
  and Arabic at 320/375/390/430/1440px. Checked missing configuration, send/retry
  requests, pagination, empty/error states, no horizontal overflow, >=44px controls
  and no browser JS errors. Inspected actual 320px FR and 1440px AR screenshots.
  First harness run failed because its own HTML lacked a UTF-8 charset; fixed the
  isolated fixture headers/meta tag. The application already supplied UTF-8.
- `git diff --check`: passed; Git reports existing CRLF normalization warnings.
- A final lint run initially included the generated isolated browser bundle.
  Added only `tests/browser/artifacts/**` to ESLint's generated-output ignores;
  actual fixture, loader and browser test sources remain linted.
- Local production-build preview started at **http://127.0.0.1:3011/**, process
  **19736**, hidden Node/Next process (not an open exec session). Verify the process
  identity before stopping it. Logs are ignored files under
  `tests/browser/artifacts/local-preview.stdout.log` and `.stderr.log`.
- Local HTTP smoke: `/`, `/services`, `/login`, `/admin/login` returned **200**;
  unauthenticated email queue and staff applications GET returned **401**.
  These public route checks do not certify the new authenticated portal against
  production; new database migrations are deliberately not installed there.
- No live backend/email-provider test, new production migration, account mutation,
  deployment, commit or push in this resumed pass.
- Git remains `main` at `c851625`: 64 modified tracked files, 2 previously moved
  tracked paths, 78 untracked files, nothing staged. All checkpoint files preserved.

### Exact next development task

Email queue foundation is implemented and locally validated. Continue with the
public/member opportunities UI and admin application/configuration/content screens
from Section 7. Reuse the new APIs, don't recreate the outbox. Complete the missing
additional-information response path and secure resource endpoints alongside those
screens, then wire granular grants across the old platform. Keep the two new
migrations coordinated with code; do not deploy or apply live without authorization.

### Still required

- Complete remaining public/member portal screens, applicant response workflow,
  private upload/download APIs, administrator portal/content screens, and full
  granular permission enforcement across old modules/RPCs/RLS. Existing broad
  general admin policies have NOT been certified as granular by this email work.
- Mobile admin drawer/header-overlap work still pending. New queue responsiveness
  does not certify the entire admin shell.
- Configure a verified provider and Supabase Auth SMTP independently; no successful
  external email delivery can be claimed. Scheduled queue draining is not yet
  configured; current triggers are after-response and explicit admin processing.
- Apply the portal and email migrations together with compatible code only after
  explicit live authorization and all remaining acceptance/deployment gates.

## 15. Current Task - Separate Career Recruitment and Membership

User brief: `C:/Users/ThinkPad/Downloads/COMIPRO — Separate Recruitment and Membership Workflows.txt`.
User said continue during implementation. No production deployment/database changes
are authorized by this brief. Preserve routes and all prior work. This task is not
the older unfinished opportunities-portal expansion.

### Implemented and Locally Validated

- Added own-account `loadOwnMembership` / `/api/recruitment/membership` GET, no
  caller-supplied user ID, no writes on page access. Register page SSR loads actual
  state; MemberAuth rechecks on mount/focus/online/polling and after submission.
  Unknown database/Auth failures are not treated as "no request". Added real
  pending/active/rejected/suspended/blocked/loading states and contact/retry links.
- Removed the unconditional pending-review message before submission. Public signup
  success must be backed by an actual member record, not merely signUp error=null;
  obfuscated existing-email responses instead ask the user to verify/sign in.
- Kept membership number required. Existing validation is uppercase format +
  uniqueness; there is no external membership registry to fabricate. Manual review
  remains required; activation also checks verified Auth email.
- Added LOCAL `20261023_workflow_separation.sql`, AFTER portal/email migrations:
  member-number guard, idempotent own-user applications, explicit pending-only Auth
  trigger, read/update capability separation across member/referral tables and
  portal application foundation, guarded review with expected-status checks, safe
  lead/export RPCs. `is_admin` now means Super Admin or explicit `platform.manage`;
  module-only Admins cannot bypass through old broad policies. Existing legacy
  Admin grant was already seeded once by the prior portal migration.
- New Super-only permissions API and WorkflowPermissions dialog in account
  management delegate recruitment.read/update versus members.read/update; full
  legacy platform access is clearly separate. Account permissions revoked when an
  Admin leaves that role. Existing owner/last-Super controls preserved.
- AuthProvider loads authoritative capability sets for Admins and includes grants
  in refresh fingerprints. Server/API guards, admin hub tabs/navigation and member
  review UI now use relevant capabilities. General admin pages/APIs require broad
  platform authority; workflow-only admins enter only their allowed workspace.
- Career page/form and privacy page now have French/Arabic copy/RTL. Optional email
  can be omitted from JSON (default empty). Career language/consent saved by new
  migration. Nav uses Careers & Collaborations; member frame uses Members &
  Referrals, with preserved URLs and links between both areas. Shared footer now
  localizes existing content and exposes both workflows.
- Member dashboard shows actual rejection/suspension text and refreshes membership
  updates; passes only needed fields rather than full internal member rows.
- Follow-up audit closed an alternate activation path in the unfinished portal:
  `claim_portal_application` now requires recorded manual approval, a confirmed
  matching Auth email and membership number. Auto-approval configuration alone
  cannot activate members. `recruitment_active` dynamically checks confirmed email.
- Registration handles Supabase's existing-email obfuscated signup response and
  explicit duplicate-email codes without claiming a saved request. Expired existing
  sessions refresh the own-state form instead of becoming anonymous applications.
- Member intro now uses actual portal registration/intake/maintenance configuration,
  not the unrelated video published flag. Closed intake disables the request CTA.
- Reviewer screen is localized FR/AR; phone/email/reference values use isolated LTR
  formatting in RTL. Signed-in registration footer now links to the account.

### Final Validation

- Full `npm test`: **95 passed, 0 failed**, including PGlite migration/RLS/RPC role
  tests, verified-email gating, manual-claim bypass prevention, independent workflow
  permissions, stale review conflicts, owner safety and repeat migration.
- TypeScript passed. Full lint: no errors, 10 existing image optimization warnings;
  focused lint covers final RTL changes. Final Next 16.4.3 webpack build passed,
  generating **177 routes**. Production dependency audit: **0 findings**.
- Workflow real-component browser harness: 10 FR/AR configurations at
  320/375/390/430/1440px. Explicit-only submission, true status messages, stale and
  database errors, anonymous signup ambiguity, career review/save, permission
  delegation, no horizontal overflow and no browser JS errors passed.
- Header regression: 5 language/theme/desktop/mobile configurations passed.
  Workspace switch: 10 local Auth UI fixtures passed, including narrow workflow
  staff, broad Admin, Super, blocked/unavailable/client cases and desktop overlap.
- Read-only local HTTP smoke: nine public pages 200, anonymous snapshot no PII,
  caller-selected membership target 400, staff APIs 401, cross-origin mutation 403.
  No successful real forms were submitted; browser API/Auth fixtures are mocked,
  not evidence of connected production login or email delivery.
- Visually inspected FR mobile forms, AR forms, permissions and reviewer dialog.
  Generated artifacts/logs remain ignored. `git diff --check` passed.
- Current local preview: **http://localhost:3011/**, hidden process **24668**,
  exact command Next start on 127.0.0.1:3011. Earlier preview processes 19736 and
  13948 were stopped after identity checks. Verify current process before stopping.
- Full report: `COMIPRO_WORKFLOW_SEPARATION_2026-10-23.md`; updated role guide:
  `docs/recruitment-permissions.md`. No staged changes, commit, push or deployment.

### Remaining Release Conditions / Next Work

1. New SQL is LOCAL ONLY. Stage the existing Comipro baseline followed by
   `20261023_opportunities_portal.sql`, `20261023_recruitment_email_delivery.sql`,
   `20261023_workflow_separation.sql`. Do not glob unrelated restaurant migrations.
2. Local env still points at the existing production DB. New authenticated paths
   may show configuration unavailable until compatible schema is installed. Use
   isolated staging/test accounts for connected verification; don't submit real
   production forms. No production migration or record mutation was authorized.
3. Configure verified provider and separate Supabase Auth SMTP; no live email
   delivery is claimed. Outbox scheduling and distributed rate-limit configuration
   remain release checks. Never print server secrets.
4. Obtain explicit authorization for a coordinated live schema/code release.
5. Older opportunities UI/CMS, applicant additional-information response/private
   assets, broad remaining module RBAC and mobile admin drawer are separate prior
   backlog, not completed by this workflow-separation task. Preserve all dirty work.

## 16. Authorized Production Release - 23 October

The user asked to deploy the final version and confirmed database access/updates.
Only Comipro was targeted; other project aliases/websites were left alone.

- Published and promoted `dpl_DYwurdyciF9AoXqBEgj9HquvJuA6` with Vercel CLI,
  initially `--prod --skip-domain`. Main alias verified as
  **https://comipro-best-version.vercel.app/**. Immutable URL:
  https://comipro-best-version-j9rbd2dfr-comipros-projects.vercel.app.
- Vercel build passed (177 routes). Existing Production Supabase URL/public/server
  environment variables retained. No provider credentials added or exposed.
- Supabase dashboard authorized session used to export a local targeted schema,
  function, policy, constraint and settings snapshot, NOT a complete data backup.
  Ignored path: `tests/browser/artifacts/pre-release-schema-20261023.csv`.
- Applied the three October 23 migrations as a single transaction after a successful
  rollback-only live preflight. `scripts/prepare-workflow-release.mjs` builds exact
  source bundles, hashes, receipts, timeouts and preservation checks. Generated SQL
  and checksums are ignored artifacts. Live results `preflight_ok` and `apply_ok`.
- Existing profiles/orders/members/career applications/prospects fingerprint checks
  passed. Counts retained: 7 profiles, 4 orders, 3 candidatures, 1 membership,
  1 enabled Super Admin. No passwords, roles or customer rows changed. Settings
  receive closed portal defaults; old outbox gets honest legacy status migration.
- Read-only role verification (`tests/workflow-release-readonly.sql`) passed against
  real owner/reviewer identities and anonymous context, then rolled back. Owner
  retains Super access; reviewer cannot read other members/prospects or general
  admin; anonymous cannot read candidatures. Not proof of fresh password sign-in.
- Live browser regression passed: 16 public routes, 7 protected redirects, Google
  provider only, 390/1440px logos/no overflow/no page errors. All 15 live negative
  API requests were rejected without creating records. New membership/settings/
  permission endpoints were checked on the actual main public alias.
- Remaining external conditions: membership intake remains CLOSED; verified privacy
  contact/intake approval and verified email provider/Auth SMTP required before
  opening it. No SMTP delivery test, account creation, real form submission,
  commit or push in this release. Broader unfinished scope remains in Section 15.
- Release report: `COMIPRO_PRODUCTION_RELEASE_2026-10-23.md`.
- Additional live workflow checks: careers/privacy/member intro/register all 200
  with no overflow at FR 320px and AR 390px. FR 1440px careers/privacy passed;
  membership network-idle wait timed out once, then fresh DOM-ready checks passed
  for intro/register (200, French headings, no overflow or browser page errors).
  Bounded deployment 5xx log query returned no logs, not a monitoring guarantee.
- Public homepage is open as an in-app browser deliverable. Screenshot:
  `tests/browser/artifacts/published-comipro-20261023.png`. Local preview remains
  on 3011/process 24668. No deployment/test processes remain pending at close-out.

## 17. Admin Layout and Outgoing Email Configuration - 24 October

- Removed the public navigation bar from authenticated admin pages (admin login
  retains it). Replaced the duplicate logo/header and clipped mobile navigation
  with a compact administration header, responsive menu and client-workspace
  switch. Localized the outgoing-email pagination label in English, French and
  Arabic.
- `npm run typecheck`, local production build, and Vercel production build passed.
  No test suite was run in this task.
- Deployed and aliased `dpl_4K1ECHEgYFAYctKkUV6cV94XqZjB` to
  **https://comipro-best-version.vercel.app/**. `/api/health` returned `ok`.
- Email sending is still **not configured**. Vercel Production currently has only
  the Supabase variables; there is no `EMAIL_PROVIDER`, `RESEND_API_KEY`,
  `SMTP_FROM`, `NEXT_PUBLIC_SITE_URL`, or `RESEND_WEBHOOK_SECRET`. The switched
  Resend workspace lists `comipro.ma`, status **Not Started**, with DNS hosted at
  Cloudflare. A sending-only key was created after explicit approval and copied,
  but the Vercel environment page stopped responding before it could be stored.
  The one-time key dialog remains open in Resend; the key was not exposed in chat.
  No webhook was created, and no queued customer emails were sent.
- Remaining: configure the approved key and the non-secret mail settings in
  Vercel Production; create and store the approved webhook signing secret; verify
  `comipro.ma` DNS records at Cloudflare and choose the sender address; then
  configure Supabase Auth SMTP separately if signup/password recovery email is
  also required. Do not send queued messages until the owner explicitly asks.

## 18. Membership Intake Approval Gate - 24 October

- User asked to reopen member signup while withholding member access until a Super
  Admin approves. Production portal settings were read-only checked and are closed:
  `open=false`, `accept_applications=false`, `registration_enabled=false`,
  `manual_approval=true`; privacy contact was empty.
- User explicitly approved `ettolbahamza2@gmail.com` as the privacy contact.
- Updated public copy in `src/lib/recruitment/membership.ts` and
  `src/components/recruitment/visitor.tsx` to explain manual approval. Tightened
  `portalConfigurationSchema` to require manual approval.
- Added `database/migrations/20261024_membership_intake_manual_approval.sql` to open
  intake, set the approved privacy contact and bilingual notice, require manual
  approval at the database level, and restrict activating members / approving
  membership applications to Super Admins. New accounts remain pending; pending
  dashboards expose no referral tools or member content.
- `npm run typecheck` and `npm run build` passed. After the owner reauthenticated
  and confirmed the production action, the migration ran successfully in the
  Supabase SQL Editor (`Success. No rows returned`). Live settings now report
  `open=true`, `accept_applications=true`, `registration_enabled=true`,
  `maintenance=false`, `manual_approval=true`, and the approved privacy contact.
- Deployed production `dpl_8h5vNzvqW5AkuseTx4ey9vhj9hTF` and aliased
  **https://comipro-best-version.vercel.app/**. Then wired the approved portal
  contact into the membership privacy page and deployed `dpl_BRFTEwkSihqVhKyra1iwNiBTcEnB`
  to the same alias. `/recruitment` returns 200 with the signup button and Super
  Admin approval notice; `/recruitment/register` returns 200 with the signup form;
  `/recruitment/privacy` displays the approved contact; the closed message is
  absent; `/api/health` reports `ok`; final live settings retain manual approval.
  No account was created as a test. Supabase Auth SMTP is still unconfigured, so
  confirmation email rate limits may still affect new signup.

## 19. Dedicated Membership Approval Queue - 24 October

- The user could not distinguish career applications from member-access requests
  in `/admin/recruitment`. Added a dedicated `/admin/memberships` page and a
  “Membership approvals” sidebar link visible only to Super Admins.
- The new page filters the existing membership records to `pending`, so career
  applications in `recruitment_leads` remain separate and unchanged. Super Admin
  decision controls reuse the membership review API and database approval gate.
- `npm run typecheck` and `npm run build` passed. Vercel production deployment
  `dpl_A5yhCoaLZei5vfK6CYnwRTT5Zvsr` completed successfully and was aliased to
  **https://comipro-best-version.vercel.app/**. The protected route responds with
  the expected authentication redirect when requested without an admin session.

## 20. Membership Queue Empty-State Diagnosis - 24 October

- The user reported that the Super Admin queue showed no request. A read-only
  production SQL aggregate confirmed: 1 Auth account created in the last 30 days,
  0 of those with recruitment signup metadata, 0 pending membership rows, and 1
  total membership row. No names, emails, or phone numbers were queried.
- Therefore the recent account was created through standard client signup, not
  `/recruitment/register`; standard client accounts do not create membership
  approval requests. The queue query itself filters correctly for pending rows.
- Updated the pending-queue empty-state copy and added a direct link to
  `/recruitment/register` so applicants use the membership-request workflow.
  `npm run typecheck` and `npm run build` passed.
- Deployed production `dpl_FyiBeAcWBa3DpMayeApnNPi4g3nu` to
  **https://comipro-best-version.vercel.app/**. The user still needs to submit a
  membership request via the linked form; no existing account was converted and
  no membership decision was made.

## 21. Membership Number Signup Blocker - 24 October

- Follow-up confirmed the user still could not get an account into the approval
  queue. The member registration form and production DB both required a
  pre-issued membership number, which a new applicant would not have.
- Made the number optional when requesting membership. Only a Super Admin can
  assign a unique valid number during approval; activation still requires a
  confirmed Auth email and the existing Super Admin permission check. A
  pending member receives no referral/member access.
- Applied the migration to production Supabase and verified the old
  `membership_number_required` constraint count is 0 and the new five-argument
  `review_membership_request` RPC is present (count 1).
- `npm run typecheck`, local production build and 10 workflow-separation tests
  passed. The recruitment suite also passed (21 tests).
- Deployed Vercel production `dpl_vvPVtRt8cFjtXGSKZhMcAb4jtHZR` and aliased it
  to **https://comipro-best-version.vercel.app/**. Verified the live
  `/recruitment/register` shows the membership number as optional.
- No production test account or membership application was created. User must
  submit the dedicated form; ordinary client signup and the separate careers
  form do not create membership approval records. Existing clients should log
  into the membership portal, then return to the form and submit the request.

## 22. Membership Signup 503 Diagnosis - 29 October

- Production logs showed membership signup returning HTTP 503 from Supabase
  Auth. The exact Auth log later identified a database trigger failure:
  duplicate key on `recruitment_members_membership_number_key`.
- The email address was not the cause. A supplied membership number already
  belonged to another member, and the Auth trigger failed the entire signup
  transaction before the pending membership row could be created.
- Deployed production `dpl_7w89UQbNSC1AM55QMCysYJZPyAsB` first to add safe
  signup diagnostics. No form values or email addresses are written to logs.

## 23. Duplicate Membership Number Signup Fix - 29 October

- Added and applied `20261029_membership_duplicate_signup.sql` to production.
  Both new-account signup and authenticated membership requests now lock
  number claims before checking uniqueness. If a supplied number is already
  assigned, the request is still saved as `pending` with a null member number;
  the Super Admin can assign a unique number during approval. Pending accounts
  remain blocked from member tools.
- Verified in Supabase SQL Editor that both registration functions contain the
  duplicate-handling logic and `recruitment_members.membership_number` remains
  nullable.
- Updated the French/Arabic form helper so applicants know a duplicate number
  will be left blank for admin assignment. Added a PGlite regression test for
  duplicate public and authenticated submissions.
- `npm test`: 96 passed. `npm run typecheck` and `npm run build` passed.
- Production Vercel deployment `dpl_B3Wnj8xpwnXFFJjjQCkRNoxdgxnY` is READY
  and aliased to **https://comipro-best-version.vercel.app/**. The live
  `/recruitment/register` page displays the updated guidance.
- No production test account was created. The user should retry their
  membership form; their failed attempt did not create a pending record.
