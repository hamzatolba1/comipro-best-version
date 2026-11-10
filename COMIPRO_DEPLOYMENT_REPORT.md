# Comipro Deployment Status - 2026-10-18

## Current Release - 2026-10-22

The live domain now points to `dpl_6xHX7EywgmHkD4eHMKuk1Ykxzsdw`.
Recruitment permissions and the owner Super Admin bootstrap are installed; real
signed-in integration tests and production login/logout passed, and disposable
fixtures were cleaned. See the authoritative
[2026-10-22 release record](COMIPRO_RECRUITMENT_RELEASE_2026-10-22.md).
The records below describe older releases and do not supersede that record.

## Published Production Release - 2026-10-19

https://comipro-best-version.vercel.app

Deployment `dpl_44HZVRDYX7rwSchCLZVRwcvqVySq` was built with Production environment values, passed Vercel compilation/TypeScript with 170 routes, and was promoted to the main domain. The Vercel alias API independently confirmed that domain points to this exact deployment. The sensitive server key now targets Production and Preview. No password or account role was changed. All 15 negative API checks passed against the public main domain. The site is published for review/controlled use; custom email delivery and actual signed-in acceptance remain launch requirements. [Current release record](COMIPRO_RELEASE_2026-10-19.md).

The older Preview records below are historical and are not the final link to share.

## Latest Follow-Up Deployment: Navigation and Recruitment Repair

https://comipro-best-version-ifuzorogl-comipros-projects.vercel.app

Deployment `dpl_E7FGvBAJ2rnC95By8V56oHsxLU9L` contains the database-role-based admin/client switch in the header and both workspaces. Vercel compilation, TypeScript and generation of 169 pages passed. This remains a protected Preview using the previously configured production database credentials; the production website was not promoted/replaced and no new protection exception was added.

The live recruitment configuration error was traced to missing tables/functions. A focused, transaction-wrapped installation was applied and verified as documented in `COMIPRO_DATABASE_CHANGES.md`. This is the first remote schema change in these follow-up passes; earlier "no migration applied" notes below are historical. Existing customer records, roles, passwords and other project databases were not changed. Full live browser journeys and unrelated pending operations migrations remain unverified.

## Latest Configuration and Redeployment

After the user signed in to Vercel and explicitly authorized adding the production database credential to Preview, `SUPABASE_SERVICE_ROLE_KEY` was transferred directly between the authenticated Supabase and Vercel dashboards without printing or writing its value. Its decoded role and project reference were checked before transfer. It is saved as a Sensitive/Secret variable with target **Preview only**; a read-only Vercel API check confirmed this. Production and Development variable values/targets were not changed in this step. No database migrations, test account changes or test writes were performed.

The subsequent deployment `dpl_5H4sNLQhojjtXaN2s6YCmbCSQfWd` is **READY**, independently confirmed through the deployment API:
https://comipro-best-version-e3rqn22on-comipros-projects.vercel.app

Vercel compilation, TypeScript and generation of 169 pages passed. This is a protected Preview, not a production promotion or proof of successful live authentication/messaging. No deployment-protection override was requested or added. The key-setup blocker is resolved; remote schema compatibility and genuine live journeys remain unverified. Preview still shares production data by the user's explicit choice, so do not run write-based staging tests against it.

Masked UI evidence: `tests/browser/artifacts/vercel-preview-server-key.jpg` (ignored local artifact). The historical pass notes below describe the state before this key was added.

## Existing Client Preview

The previous repair pass, not this new operations pass, was deployed as `dpl_68CxvGG9UXugyP9NsnL7irrJKHMY`:
https://comipro-best-version-h8j3795jl-comipros-projects.vercel.app

It was verified READY, with six public routes returning 200. The user approved making only that deployment domain public; production and other previews retained their protection. This older URL does **not** include the new CRM/inbox/mobile fixes.

## New Operations Pass

On 2026-10-18, at the user's request to deploy, the latest code was uploaded as a protected review Preview, not promoted to production:

- URL: https://comipro-best-version-19aw2lb1x-comipros-projects.vercel.app
- Deployment: `dpl_9mtabtLe9oai2Scfa5FsGdvDTZbF`
- Vercel build and TypeScript passed, with 169 generated pages. A subsequent read-only deployment API request confirmed `readyState: READY` and no production target.
- Anonymous root request returned 302 to `vercel.com`, confirming Vercel sign-in protection remains enabled. No protection exception was added for this deployment.
- No remote database migrations or test writes were performed. Production deployment and data are unchanged.

This is a review build, **not a verified fully functional final release**. The server-only credential is absent and migration compatibility/live sign-in and transport tests remain unverified. A read-only local-key schema-discovery request returned 401; this does not validate the deployment's credentials or prove a specific authentication root cause. The Preview uses production database configuration by the user's explicit choice; do not perform write-based staging tests against it.

Local checks also passed: 54 unit/database tests, TypeScript, production build and lint (zero errors, ten warnings). Browser coverage is detailed in `COMIPRO_TEST_REPORT.md`.

At the earlier review deployment, read-only Vercel environment-name inspection confirmed the public URL/key targeted both Production and Preview, with separate unchanged Development entries and no service-role credential yet. The server credential has since been configured as recorded above. Secret values were not displayed or copied to reports.

## Required Staging Setup

### Subsequent User Decision: Shared Production Database

On 2026-10-18, after being warned that Preview writes affect real accounts and data, the user explicitly approved connecting Preview to the existing production Supabase project instead of separate staging. The Vercel targets for `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` now include both Production and Preview; values, types and Development entries were not changed. Read-only API verification confirmed the targets. A subsequent review Preview deployment is recorded above; no database migration was performed.

The initial server-key setup required Vercel browser sign-in; this is now completed and redeployed as recorded above. Do not treat this shared-database Preview as isolated staging or run the destructive/write-based verification journeys below against it. Existing older deployments do not automatically receive newly saved environment settings. The original isolated-staging procedure below remains the recommendation for full live verification.

1. In the existing Vercel project, configure these for **Preview only** using the staging Supabase project:
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (anon/publishable key), `SUPABASE_SERVICE_ROLE_KEY` (server only). Never use a secret/service-role key under a public variable. Do not change Production to staging values.
2. Review/apply missing staging migrations in the exact sequence in `COMIPRO_DATABASE_CHANGES.md`; confirm publication/grants/RLS and create dedicated staging accounts.
3. Configure Supabase Authentication URL Configuration for the exact new Preview origin and `/auth/callback` and `/reset-password` redirects; configure Google/Apple provider callbacks only if those providers are actually enabled. Public variables are bundled at build time, so changing Vercel variables requires a new deployment.
4. Re-run a verified build and deploy to the existing project's Preview environment, not production. Inspect actual readyState rather than relying on a CLI message.
5. Run genuine valid/invalid login, refresh/logout/recovery, two-customer/admin message isolation/delivery, order updates/reconnects, CRM and recruitment tests. Do not send real customer emails or payments.
6. Decide separately whether a new preview should be public; the earlier authorization exception applied to one specific preview domain. Do not disable protection for the whole project or expose automation bypass secrets.
7. Promote to production only after migrations/configuration and critical signed-in verification pass. No claim of production readiness is made by this report.
