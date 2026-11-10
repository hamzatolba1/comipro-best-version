# Comipro Recruitment and Permissions Release

Date: 2026-10-22 (Africa/Casablanca)

## Release State

- Application build: passed locally and on Vercel.
- Database permission and public-form migrations: applied successfully to the
  confirmed Comipro production project `tihmuyrhagttsmkkzgjy`.
- Production candidate: `dpl_6xHX7EywgmHkD4eHMKuk1Ykxzsdw`, READY.
- Main domain promoted and alias verified against that exact deployment ID:
  https://comipro-best-version.vercel.app.
- Owner bootstrap applied and read back: the existing confirmed
  `ettolbahamza2@gmail.com` account is an unblocked `super_admin`. No password changed.
- Final live audit passed, including production login and logout. All disposable
  test accounts, candidatures, contact submissions and orders were removed.

## Root Causes and Repairs

1. The database contained a real public candidature, but the main Recruitment page
   initially displayed membership requests instead. These are different tables and
   workflows. Recruitment now opens public candidatures by default and keeps the
   membership, referral contacts, statistics, shared content, history and email queue
   in their existing tabs. No original candidature was duplicated or deleted.
2. Several admin queries converted failures to empty arrays. The affected server
   pages now raise a recoverable error; client lists distinguish loading, failure,
   no matches and genuine empty results. Candidate/lead refresh clears misleading
   stale results when the request fails.
3. Only `admin` and `client` were previously understood consistently. The shared
   role model now distinguishes `super_admin`, `admin`, `recruitment_manager` and
   `client` across navigation, server guards, APIs and PostgreSQL policies.
4. General account editing did not provide a recruitment-only grant. The Users
   directory now supports search, role filtering, pagination, visible permissions,
   confirmed role changes, and a separate status/notes permission for managers.
5. Access refresh was not reliable after role changes. The authoritative profile is
   revalidated on realtime updates, focus, reconnection and a 30-second catch-up.
   Server/API/database revocation does not wait for a refreshed JWT.
6. The contact form lost optional fields and could fail to reset after an awaited
   request. The request now retains the form reference, preserves validation and
   error feedback, persists all collected fields, and uses idempotent retries.
   A real searchable admin contact inbox is available under Support.
7. Order analytics could be capped by the REST row limit. Aggregation now runs in
   a guarded PostgreSQL function and is covered with more than 1,000 orders.
8. A generated development validator still referenced the moved recruitment route
   group. Only that generated cache file was removed; the clean build and standalone
   TypeScript check subsequently passed. Public route URLs were not changed.

## Security Model

See [the permission matrix and operator guide](docs/recruitment-permissions.md).

- Recruitment Managers can read candidatures and recruitment contacts only within
  the staff workspace. Editing status/notes requires an explicit additional grant.
- General admin modules and general customer data remain unavailable to managers.
- Existing ordinary admins retain operational access and can block/unblock clients,
  but cannot grant staff roles or change staff permissions.
- Only Super Admins assign/revoke staff roles or modify staff access.
- Role authority comes from the protected profile, never editable user metadata.
- Expected-state checks prevent stale access/status changes from overwriting newer
  changes. Transactions and a shared advisory lock serialize access mutations.
- Profile insert/update/delete guards also cover direct REST writes and Auth account
  deletion cascades. The last active Super Admin is protected.
- Candidate history, role-access audit and admin notifications are persisted.
- RLS remains enabled. Anonymous visitors cannot read candidatures or contact data.
- Server credentials were transferred privately to an opt-in audit process in memory,
  not written to source, artifacts, screenshots, this report or a credentials file.

## Migrations

| Migration | Purpose | Live Status |
| --- | --- | --- |
| `20261019_recruitment_rbac.sql` | Four roles, explicit recruitment write grant, guarded access RPC, audit, RLS, realtime, candidature notification | Applied |
| `20261019_public_form_operations.sql` | Full contact fields, retry integrity, contact review RPC, order counts, realtime | Applied |
| `20261019_owner_bootstrap.sql` | Promote only the existing confirmed owner UUID after compatible application deployment | Applied and verified |

All three migrations are repeatable in the automated PostgreSQL tests. The additive
schema changes preserve customer records. The owner bootstrap does not change an
Auth password, create an account or grant access to future signups by email match.

## Principal Files

- `src/lib/auth/roles.ts`, `src/lib/auth/server.ts`,
  `src/components/auth-provider.tsx`, `src/components/auth/workspace-switch.tsx`:
  shared capabilities, authoritative profile loading and workspace switching.
- `src/app/admin/(recruitment)/`, `src/components/admin/admin-shell.tsx`,
  `src/app/admin/login/page.tsx`: isolated recruitment routes and restricted navigation.
- `src/app/api/admin/users/route.ts`,
  `src/components/admin/admin-users-manager.tsx`,
  `src/lib/validation/requests.ts`: account directory and guarded access editing.
- `src/lib/recruitment/server.ts`, `src/app/api/recruitment/`,
  `src/components/recruitment/{admin,candidate-workspace,dashboard}.tsx`:
  candidate-first workflow, manager permissions, filtering, pagination and refresh.
- `src/lib/server/query.ts`, affected admin server pages,
  `src/app/api/{messages,support-tickets,saved-services}/route.ts`:
  fail-closed authorization and truthful query-error handling.
- `src/components/contact/contact-form.tsx`, `src/app/api/contact/route.ts`,
  `src/app/api/admin/contacts/route.ts`, `src/components/admin/contact-inbox.tsx`,
  `src/app/admin/(panel)/support/page.tsx`: connected public contact/inbox workflow.
- `tests/recruitment-rbac.test.ts`, `tests/browser/recruitment-live.mjs`,
  `tests/browser/workspace-switch-smoke.mjs`: PostgreSQL, real integration and
  isolated UI regression coverage.

Other previously completed release fixes in the dirty worktree were preserved.
Crave, Piscine Sirius and unrelated project databases were not modified.

## Verification

- `npm test`: **68 passed, 0 failed**, including database migration compatibility,
  four-role isolation, metadata escalation rejection, direct profile-write guards,
  read-only manager restrictions, explicit edit grants, immediate revocation,
  concurrency conflicts, final-owner protection, candidature idempotency/history,
  contact integrity, and uncapped order analytics.
- `npm run typecheck`: passed.
- `npm run lint`: passed with 0 errors and 10 existing image optimization warnings.
- `npm run build`: passed; 171 generated entries. Vercel build also passed.
- `npm audit --omit=dev --json`: zero reported production dependency vulnerabilities.
- Local release browser smoke: 16 public routes, 7 anonymous protected-route
  redirects, 390px/1440px logo/layout checks, no page errors or page overflow.
- Workspace-switch browser fixtures: 7 passed, including Super Admin, manager,
  client, blocked and unavailable-profile states. These are UI fixtures, not live
  login evidence; their WebSocket traffic is blocked.
- The explicitly approved live audit uses real Supabase password authentication,
  real public form submission, stored records, admin/manager pages, role grants,
  revocation, messages, orders and support/contact operations. No response mocks
  are used for successful operations. One intentional 503 tests error rendering.
  Final run and cleanup evidence are recorded below.

## Remaining Operations

The verified SMTP provider is still unconfigured. Real browser sign-in with
admin-created confirmed test users does **not** prove signup-confirmation or
password-recovery email delivery. Configure a verified sender/provider before a
broad customer signup launch. No email provider subscription, payment or secret
rotation was performed as part of this release.

Google remains the enabled social provider; Apple is not represented as configured.
This release does not certify every historic feature or third-party integration.

Production environment-name inspection also confirmed no configured shared Redis
rate-limit variables or external error-monitoring DSN. The existing process-local
rate limiter remains active, but it is not a distributed abuse-control guarantee.
Configure shared limiting and verify it across instances before a high-traffic
public launch. The explicit site-origin variable is absent; current code falls back
to the canonical Comipro production URL. No environment values were displayed.

## Deployment and Live Audit Evidence

- Immutable deployment: https://comipro-best-version-ko5ue2baw-comipros-projects.vercel.app
  (deployment protection retained).
- Public production: https://comipro-best-version.vercel.app.
- Admin entry: https://comipro-best-version.vercel.app/admin.
- Recruitment: https://comipro-best-version.vercel.app/admin/recruitment.
- The main alias API resolved to `dpl_6xHX7EywgmHkD4eHMKuk1Ykxzsdw` after promotion.
- Production browser smoke repeated successfully: all 16 public routes returned
  200, all 7 protected anonymous routes redirected correctly, desktop/mobile logos
  loaded, no page errors and no horizontal page overflow.
- All 15 malformed, unauthenticated and cross-origin API checks were rejected
  correctly without creating records.
- Vercel request-log query for this deployment's last 30 minutes returned no 5xx
  requests. This is a bounded post-release check, not continuous monitoring.
- Live run `1e26fb9c-ba5c-49e7-a2d0-70ff5da91365` completed with exit 0. Its ignored
  local manifest is `tests/browser/artifacts/live-audit-1e26fb9c-ba5c-49e7-a2d0-70ff5da91365.json`.
- Four real test users signed in with passwords and retained sessions after refresh.
  A public browser submitted a candidature, received the stored reference, retried
  without duplication, and the filtered admin screen picked it up automatically.
- The Super Admin used the actual Users dropdown/confirmation to grant a manager
  role. Admin APIs rejected the manager; other customers' conversations were not
  visible; general admin pages redirected to recruitment. Read-only status editing
  was rejected, an explicit write grant allowed an audited update, stale updates
  conflicted, and revocation took effect with the same session. Client and ordinary
  admin attempts to assign privileged roles failed. Last-owner demotion failed.
- A real test client placed a marked cash order, exchanged persisted messages with
  the test Super Admin, saw the reply, and created a support ticket. The admin order
  transition and contact inbox persistence also passed.
- One deliberate 503 proved that the candidate list shows an error instead of a
  false empty state. Successful operations were not mocked.
- On the promoted public domain, the candidature retry returned the same reference;
  actual admin password sign-in, refresh, private-candidature access and logout all
  passed. After logout, the account directory correctly returned 401.
- Cleanup manifest reports `fixturesCleaned: true` and no remaining test accounts.
  A separate production SQL read confirmed: original candidatures **1**; temporary
  Auth accounts **0**; temporary candidatures **0**; temporary contacts **0**;
  temporary orders **0**. Original candidature IDs were checked before and after.
  Security audit records were retained; unrelated customer data was not modified.
- Local ignored screenshots include `live-manager-mobile.png`,
  `live-admin-candidate.png`, `production-home-390.png`,
  `production-home-1440.png`, and `production-database-cleanup.png`.

Earlier audit attempts stopped on test-harness timing, an incorrect expectation
that the shared client inbox API should return 403 rather than its correctly scoped
empty list, and an ambiguous alert selector. Those attempts were not counted as
passing. Their temporary accounts and records were safely retired during recovery;
the final run above completed all checks and cleanup.
