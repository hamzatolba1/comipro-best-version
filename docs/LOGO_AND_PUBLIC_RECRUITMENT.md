# Official Logo and Public Recruitment

Current deployed results supersede historical status notes below: see the
[2026-10-22 release record](../COMIPRO_RECRUITMENT_RELEASE_2026-10-22.md) and
[staff permissions guide](recruitment-permissions.md).

## Scope

The supplied PNG is preserved byte-for-byte at `public/brand/comipro-official.png`. `BrandLogo` renders it through `next/image`. The white backing was subsequently removed at the user's request. The user approved white lettering in dark mode: a CSS-clipped duplicate of the original image changes only the lower wordmark's presentation, leaving the green symbol and source PNG unchanged. The image retains its aspect ratio, with only the outer transparent padding cropped by the display container. It is used in navigation, footer, member navigation, administrator sidebar/login, metadata, manifest and the app icon. The old favicon is retained at `public/brand/legacy-favicon-original.ico`; `/favicon.ico` redirects to the official PNG.

The public corporate application form is `/recrutement`. Administrator management is `/admin/recruitment/applications`, protected by the existing admin layout and server authorization. The existing `/recruitment` referral/membership system remains separate and unchanged in purpose. Applications do not create accounts or grant member/admin access.

## Candidate Workflow

The form requires name, phone, city, area of interest and explicit consent. E-mail, professional experience and motivation are optional. Phone numbers are normalized to international format. Client and server share the validation schema. No CV or identity document is requested: the prior recruitment specification does not require one, and the initial public contact does not justify collecting additional files.

Submission is confirmed only after the server returns a saved database reference. Recoverable errors leave form values intact. An opaque submission UUID is hashed for idempotent retries; changed payloads cannot overwrite a previously saved application. Separate intentional applications are allowed, so candidates are not permanently locked out by their phone number.

Administrators can see actual database counts, the most recent applications, search name/phone/e-mail, filter status/category/dates, sort and page through 25 records at a time. Detail dialogs contain contact links, experience, motivation, notes, saved status and the most recent 100 history entries. Statuses are Nouveau, En cours d’examen, Présélectionné, Accepté and Refusé. No automatic acceptance/rejection occurs.

## Database Rollout

Back up the existing Comipro database and storage separately before changes. Use a staging project first. For a fresh database install the Comipro base schema, followed by this whitelist only:

1. `database/migrations/20260722_platform_hardening.sql`
2. `database/migrations/20261013_recruitment.sql`
3. `database/migrations/20261014_comipro_security_and_recruitment_media.sql`
4. `database/migrations/20261015_public_recruitment_applications.sql`
5. `database/migrations/20261018_order_integrity.sql`
6. `database/migrations/20261018_realtime_operations.sql`
7. `database/migrations/20261018_recruitment_module_access.sql`
8. `database/migrations/20261018_release_alignment.sql`
9. `database/migrations/20261019_recruitment_rbac.sql`
10. `database/migrations/20261019_public_form_operations.sql`
11. Deploy the role-aware application, then apply
    `database/migrations/20261019_owner_bootstrap.sql` only for the explicitly
    identified existing production owner. Other installations must establish their
    own verified initial Super Admin through an authorized database operator.

Check the migration history before applying an already installed file. Do not rerun the base schema blindly on an existing deployment. Do not execute the unrelated `20260723_crave_*` migrations.

The application tables are private under RLS. Anonymous visitors have no table or RPC access; the validated public API alone calls the service-role submission RPC. Clients cannot read candidates or change statuses. Recruitment Managers can read candidates; an explicit grant is required for status/notes updates. Platform admins can update recruitment. Even staff cannot directly modify application rows through a generic table update; the controlled RPC records status/note changes and the actor, with an expected-status check to detect stale updates.

## External Configuration

Required variables:

- `NEXT_PUBLIC_SUPABASE_URL`: project origin, without `/rest/v1/`.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: publishable/anon key.
- `SUPABASE_SERVICE_ROLE_KEY`: server-only key; never put it in `NEXT_PUBLIC_*` or chat.
- `NEXT_PUBLIC_SITE_URL`: deployed Comipro origin.
- Both `RATE_LIMIT_REDIS_REST_URL` and `RATE_LIMIT_REDIS_REST_TOKEN`: shared production rate limiting.

Supabase owns existing authentication, email delivery and roles. Vercel account ownership does not automatically grant website administrator access. Existing admin accounts remain necessary. The new application workflow sends no unsolicited candidate emails; existing member-account mail behavior is preserved.

The operator must approve the privacy wording and define a documented retention period and privacy-request handling process before production collection. No claim of legal compliance is made by this implementation.

## Vercel

The existing local link points to project `comipro-best-version`. Original Git metadata was unavailable during the deployment audit. Git was subsequently initialized inside this package only, following the user's explicit request to upload it to a private GitHub repository. This does not restore the missing earlier history or connect Vercel to GitHub automatically. Do not create another Vercel project as a workaround.

1. Authorize the existing Vercel account through `vercel login` or the Vercel integration.
2. Verify the linked project, deployment settings and production environment; do not print environment values.
3. Apply and verify the migration whitelist against the matching Supabase project in staging, then production after backup.
4. Run checks and deploy with the existing linked project workflow.
5. Verify deployed logo, navigation, candidate submission, admin role checks, candidate listing and saved status on refresh. Use one clearly marked test candidate and remove it through an authorized operator after verification.

If the migrations/server credentials have not been configured, the public form returns an explicit unavailable error rather than a fake success. Do not advertise it as production-functional before integration verification. A local successful build is not a successful Vercel deployment.

## Verification Commands

```powershell
npm run test
npm run typecheck
npm run lint
npm run build
npm audit --omit=dev --audit-level=moderate
npm run start -- --port 3007
# Separate terminal:
$env:BROWSER_TEST_URL='http://localhost:3007'
npm run test:browser
```

The database suite executes the actual migrations in PGlite with role/RLS checks, including saved applications, repeated submissions, explicit consent, restricted reads, forbidden status changes and administrator history. Browser submission fixtures deliberately avoid writing to production; actual deployed submission/admin workflows require connected staging credentials and must be verified separately.

## Verified Results (14 October 2026)

- 44 unit/database tests passed, including the new migration under role isolation.
- TypeScript check and production build passed.
- Lint passed with zero errors; 11 existing image optimization warnings remain.
- 15 browser checks passed: public candidate forms at 390/1440px, retained input after failure, idempotent retry, logo loading/mobile navigation, existing Arabic/French member/referral flows and public route overflow checks.
- Production dependency audit reported zero vulnerabilities. Existing development-only transitive audit findings are documented in the earlier implementation report.
- Direct local checks: app icon returns 200; favicon redirects to the official PNG; unauthenticated candidate management redirects to admin login; private candidate API returns 401.
- Vercel login is confirmed. The existing `comipros-projects/comipro-best-version` project matches the local project ID, Next.js preset and package root. Production environment inspection shows only the two public Supabase variables. It lacks `SUPABASE_SERVICE_ROLE_KEY`, shared rate-limit variables and an explicit site origin.
- No live migration, real candidate submission or production replacement has been performed. Backend integration and actual admin browser testing remain pending until authorized Supabase access/configuration is available.

## Preview Deployment

The same existing Vercel project successfully built and deployed the preview at:

`https://comipro-best-version-705wloqlx-comipros-projects.vercel.app`

Deployment ID: `dpl_DUzP67Aw7Z8Bmatg7WkUpXv7oNPK`; confirmed READY. The public recruitment page was checked remotely and returns HTTP 200; the unauthenticated private candidate API returns HTTP 401. Deployment Protection remains enabled; use the authorized Vercel account to open the preview. This is NOT a promotion to the production domain.

Only public Supabase configuration was supplied to this preview. Real candidate submissions remain unavailable until the server key and migrations are configured. `.vercelignore` explicitly excludes environment files, Git metadata, dependencies, build artifacts, screenshots, ZIP archives and logs from uploads. No private key was supplied or printed.

Supabase CLI reports no authenticated access token on this machine. To authorize without sharing secrets in chat, connect the Supabase integration or run `npx supabase login --agent no --output-format text` in your own terminal and complete its browser verification there. Then the operator can inspect the live schema and safely apply missing migrations after backup. A verbal confirmation alone does not establish an authenticated connection.
