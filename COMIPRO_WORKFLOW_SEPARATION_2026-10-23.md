# Comipro: Career and Membership Workflow Separation

Date: 2026-10-23. Local implementation; no deployment, live migration, production
record change, password reset, commit or push was performed for this task.

Subsequent authorized release: this implementation and its migrations were published
after the user's later deployment request. See
`COMIPRO_PRODUCTION_RELEASE_2026-10-23.md` for current live status and remaining
conditions; the local implementation report below is retained as historical detail.

## 1. Root Causes

- Registration displayed a pending-review sentence before any saved request existed.
- The client inferred success from a generic signup result instead of reading the
  saved membership. Supabase may intentionally obscure existing-email signup results.
- Auth failures, stale responses and duplicate submissions could produce misleading
  state. Server configuration failures must not become an empty registration form.
- Career recruitment and the membership/referral area reused ambiguous names and
  broad staff helpers. Legacy `is_admin` policies could bypass granular grants.
- The older, unfinished opportunities foundation could activate an auto-approved
  application without the manual review now required for membership.
- Public career and reviewer screens had incomplete French/Arabic localization.

## 2. Changed Files

This list describes this continuation, not all pre-existing uncommitted work.

- Membership state: `src/lib/recruitment/membership.ts`, `membership-server.ts`,
  `src/app/api/recruitment/membership/route.ts`,
  `src/app/api/recruitment/auth/route.ts`,
  `src/app/recruitment/register/page.tsx`,
  `src/components/recruitment/member-auth.tsx`.
- Career UI and validation: `src/lib/recruitment/career-copy.ts`,
  `candidate-admin-copy.ts`, `applications.ts`,
  `src/components/recruitment/career-page.tsx`, `application-form.tsx`,
  `candidate-workspace.tsx`, `src/app/recrutement/page.tsx`,
  `src/app/recrutement/confidentialite/page.tsx`,
  `src/app/api/recruitment/applications/route.ts`.
- Authorization: `src/lib/auth/server.ts`, `src/components/auth-provider.tsx`,
  `src/components/auth/workspace-switch.tsx`,
  `src/components/admin/admin-shell.tsx`, `admin-users-manager.tsx`,
  `workflow-permissions.tsx`, `src/app/api/admin/permissions/route.ts`,
  `src/app/admin/(recruitment)/layout.tsx`,
  `src/app/admin/(recruitment)/recruitment/page.tsx`,
  `src/app/admin/(recruitment)/recruitment/applications/page.tsx`.
- Member management and existing portal guards:
  `src/components/recruitment/admin.tsx`, `dashboard.tsx`, `shared.tsx`,
  `visitor.tsx`, `src/app/recruitment/page.tsx`,
  `src/app/recruitment/dashboard/page.tsx`,
  `src/app/api/recruitment/manage/route.ts`,
  `src/app/api/opportunities/applications/route.ts`,
  `src/lib/opportunities/server.ts`, `src/lib/recruitment/content.ts`.
- Shared naming/navigation: `src/components/layout/header.tsx`, `footer.tsx`.
- Database: `database/migrations/20261023_workflow_separation.sql`.
- Tests: `tests/workflow-separation.test.ts`, `tests/applications.test.ts`,
  `tests/browser/workflow-smoke.mjs` and its component/Auth/navigation/image
  fixtures, `component-fixture.mjs`, `email-queue-smoke.mjs`,
  `header-smoke.mjs`, `workspace-switch-smoke.mjs`.
- Documentation: this report, `docs/recruitment-permissions.md`,
  `SESSION_HANDOFF.md`. Generated browser artifacts alone are ignored by ESLint.

## 3. Database and RLS

No duplicate career/member tables were introduced. The new local migration:

- Separates career permissions from membership/referral read and update policies.
- Makes legacy broad `is_admin` access require Super Admin or `platform.manage`.
- Revokes delegated grants when an Admin leaves that role.
- Preserves owner/last-Super protections and existing account roles.
- Saves career language and the actual localized consent text.
- Enforces a membership number for new writes without deleting older records.
- Makes own-account application idempotent and pending-only, with server identity.
- Requires confirmed Auth email, number and manual approval for activation.
- Requires recorded manual approval on the alternate portal claim path, even if an
  earlier configuration had auto-approved its application.
- Adds expected-status conflict checks and preserves review/audit records.

After the existing Comipro schema/release migrations, apply in staging in order:
`20261023_opportunities_portal.sql`,
`20261023_recruitment_email_delivery.sql`,
`20261023_workflow_separation.sql`.
Do not run unrelated historical restaurant migrations. Coordinate compatible code
and migrations, back up first, and obtain authorization before any live changes.

## 4. Careers Verification

`/recrutement` remains public: contact details, category, optional email,
experience, motivation and explicit consent. It creates only an existing-system
career candidature, not an Auth account or member. Server validation, loading,
success/error messages and duplicate protection are retained. Authorized reviewers
use `/admin/recruitment/applications` to inspect details, change status/notes and
view history. Read-only staff cannot update. French/Arabic and RTL are supported.

## 5. Membership Verification

`/recruitment/register` keeps existing account and signup flows. Opening it issues
only reads. The displayed message comes from actual persisted state: none,
pending, active, rejected, suspended, blocked or unavailable. A stale response
cannot overwrite a successful submission. Failure preserves form values; duplicate
signup ambiguity asks for verification/sign-in without claiming a saved request.

Membership numbers retain format/uniqueness checks and manual verification. There
is no external membership registry to claim automatic business verification.
Approvals do not change account role. Only approved, verified, unblocked members
can use their referral features. Cross-user private data remains restricted.

## 6. Permission Audit

| User | Career pipeline | Member administration | General administration |
| --- | --- | --- | --- |
| Public visitor | Submit only | Request through validated signup only | No |
| Ordinary account/member | Submit only | Own request; own referrals after approval | No |
| Recruitment Manager | Read; explicit write flag | No staff access | No |
| Career-only Admin | Career read/update grants | No | No |
| Membership-only Admin | No | Membership read/update grants | No |
| Broad Admin | Yes | Yes | Explicit `platform.manage` |
| Super Admin | Yes | Yes | Yes; role/grant assignment and protected owner controls |

Guards are enforced by server pages, APIs, RLS and security-definer functions, not
only hidden buttons. Frontend capability refresh uses authoritative profile/grants.

## 7. Verification Results

- `npm test`: 95 passed, 0 failed. Actual PGlite schema/migration/RLS/RPC tests
  include role separation, own identity, optional email, no side effects, stale
  reviews, approval/rejection, confirmed email, auto-approval bypass prevention,
  cross-user denial, grant revocation, last-owner protection and repeat migrations.
- `npm run typecheck`: passed.
- `npm run lint`: no errors; 10 existing `next/no-img-element` warnings in older
  client/order/profile/auth/service screens. They are image optimization warnings,
  not suppressed source errors. Focused checks cover the final RTL change.
- Workflow browser tests: 10 French/Arabic configurations at 320/375/390/430/1440px,
  with actual components and isolated mocked APIs. Checked no submission on open,
  persisted messages, anonymous/duplicate/error/stale states, career review/save,
  independent grants and overflow. Screenshots visually inspected.
- Workspace navigation: 10 local Auth UI fixtures passed, including narrow career
  and member staff, Super Admin, broad Admin, clients, blocked/unavailable profiles.
- Header: 5 desktop/mobile/language/theme configurations passed, including mobile
  focus/Escape behavior, official transparent logo, active links and scrolling.
- Read-only HTTP smoke: 9 public pages returned 200; anonymous own-state GET exposed
  no private data; caller-supplied membership target returned 400; protected staff
  APIs returned 401; cross-origin mutation returned 403.
- `npm run build`: passed on Next 16.4.3; 177 routes generated. Final build includes
  the RTL phone/reference formatting fix. Production dependency audit: 0 findings.
- `git diff --check`: passed after removing a trailing space in the permissions
  dialog mount. No unrelated changes were reverted; nothing was staged.

These isolated tests are not proof of a live Supabase login, SMTP delivery or a
production migration. No successful real form was sent to the production backend.

## 8. Remaining Release Conditions

- The three October 23 migrations are local only. Current local environment points
  to the existing production database, not isolated staging. New authenticated
  functionality may show configuration unavailable until compatible schema exists.
- Create isolated staging with separate test accounts and server environment,
  install migrations there, then run authorized connected Auth and role checks.
- Server needs `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and
  server-only `SUPABASE_SERVICE_ROLE_KEY`. Never share server keys in chat or Git.
- Configure a verified email provider and Supabase Auth SMTP. Built-in Auth mail
  limits are not fixed by UI changes. Portal outbox provider/webhook/scheduler setup
  is separate; see `docs/recruitment-email-operations.md`.
- Check deployment-wide rate-limit storage before multi-instance release.
- Older opportunities CMS/private asset/application-response expansion and the
  broader mobile admin drawer remain separate unfinished tasks. This report does
  not certify the entire marketplace as production-complete.

## 9. Local Preview

Actual package root:
`C:/Users/ThinkPad/OneDrive/Desktop/comipro-best-version/comipro-best-version`.

The verified local production-build preview is running at
`http://localhost:3011/`, hidden Node process 24668. Its command is Next start on
127.0.0.1:3011; verify process identity before stopping it. Ignored logs are under
`tests/browser/artifacts/local-preview.stdout.log` and `.stderr.log`. It is local
only, not a new public/client deployment.

For a new local development session:

```powershell
Set-Location 'C:/Users/ThinkPad/OneDrive/Desktop/comipro-best-version/comipro-best-version'
npm ci
npm run dev -- --hostname 127.0.0.1 --port 3012
```

Open `http://localhost:3012/recrutement` for careers and
`http://localhost:3012/recruitment/register` for membership. Use another free port
if necessary. To preview a production build, run `npm run build` then
`npm run start -- --hostname 127.0.0.1 --port 3011` on a free port.

Do not submit real forms while the local server uses production credentials.
For isolated browser checks, build first, set `BROWSER_EXECUTABLE` if needed,
then run `node tests/browser/workflow-smoke.mjs`. It blocks external requests and
does not use a production Auth session or introduce application test bypasses.
