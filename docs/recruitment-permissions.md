# Recruitment and Account Permissions

## Roles

| Capability | Client | Recruitment Manager | Admin | Super Admin |
| --- | --- | --- | --- | --- |
| Own client orders, messages and profile | Yes | Yes | Yes | Yes |
| Read career candidatures | No | Yes | `recruitment.read` | Yes |
| Edit career status and notes | No | Explicit profile permission | `recruitment.update` | Yes |
| Read members and referral prospects | Own approved membership only | No staff access | `members.read` | Yes |
| Review membership and manage prospects | Own approved follow-up only | No staff access | `members.update` | Yes |
| General administration and client account management | No | No | `platform.manage` | Yes |
| Portal content and email operations | No | No | Respective module grants | Yes |
| Assign staff roles and permissions; block staff | No | No | No | Yes |

`platform.manage` deliberately retains broad legacy administration, including both
workflows. Remove that grant when delegating only one workflow. Existing legacy
Admins were seeded by the portal migration; the role name alone does not confer
broad access after the workflow-separation migration. Read and update grants are
distinct. The permissions editor includes the corresponding read grant with write.

An existing referral membership remains a separate workflow. It never grants general
administration or public-candidature access. Pending, rejected, suspended, blocked or
email-unverified members cannot access private referral features. Career reviewers
and membership managers do not gain access to each other's workflow automatically.

## Granting Access

1. Sign in with a Super Admin account and open `/admin/users`.
2. Search the existing account by name, email, phone or exact UUID.
3. Select `Recruitment Manager` and confirm the change.
4. Leave the status/notes checkbox unchecked for read-only access. Enable it only
   when that manager should update recruitment records.
5. To revoke access, change the account back to `Client`.

For a membership manager, assign the existing `Admin` role, open its workflow
permissions dialog, remove general platform access, and select membership read and,
if needed, update. Career-only Admins use career read/update instead. This dialog is
Super-Admin-only; it preserves unrelated grants and detects concurrent grant edits.

The manager uses the ordinary login or `/admin/login`. The workspace switch opens
`/admin/recruitment`. General admin URLs redirect to recruitment and general admin
APIs deny access. Client dashboard permissions remain limited to the user's own data.

## Enforcement

- `profiles.role` and `profiles.recruitment_can_update` are authoritative. Editable
  Auth user metadata is never used to grant privileges.
- Shared role helpers drive navigation; server page guards and API guards enforce
  actual access. PostgreSQL RLS and security-definer functions enforce the same
  permissions for direct database calls.
- Access changes run through `change_account_access`, under a transaction lock,
  with an expected previous state. Concurrent edits return a conflict.
- The profile trigger also protects direct REST updates, inserts and Auth deletion
  cascades. The last active Super Admin cannot be demoted, blocked or deleted.
- Role changes are recorded in `admin_activity_logs`. Recruitment changes retain
  their existing history and audit records.
- Revocation is enforced on the next database/API request without waiting for JWT
  expiry. Navigation catches up through profile realtime events, focus and a
  30-second fallback refresh.
- Secrets stay server-side. Anonymous visitors can submit through the validated,
  rate-limited service endpoint but cannot read candidatures or private contacts.

## Migration Order

1. Apply `20261019_recruitment_rbac.sql` and
   `20261019_public_form_operations.sql` to the verified Comipro project.
2. Deploy the application version that recognizes all four roles.
3. Apply `20261019_owner_bootstrap.sql`. It promotes only the explicitly named,
   existing, confirmed owner UUID when that account is still an unblocked admin.
   It does not create an account, change a password or grant future signups access.
4. Verify owner access, then remove approved disposable integration fixtures.

The local October 23 continuation additionally requires these reviewed migrations,
in this exact order after the preceding Comipro schema and release migrations:

1. `20261023_opportunities_portal.sql`
2. `20261023_recruitment_email_delivery.sql`
3. `20261023_workflow_separation.sql`

They were subsequently applied to Comipro production in the user's explicitly
authorized October 23 release, following a successful transactional rollback
preflight. See `COMIPRO_PRODUCTION_RELEASE_2026-10-23.md`. Future updates should be
verified in isolated staging first and require deployment authorization. Do not
glob all migration files: unrelated historical restaurant
migrations must not be applied to Comipro. The broader opportunities UI remains
unfinished; its database foundation is not a separate ready-to-launch portal.

Do not roll back to old code that only recognizes `admin` while the owner has the
`super_admin` role. Use a compatible release or a reviewed database recovery plan.
Never drop customer tables or disable RLS to work around an access failure.

## Verification

`npm test` runs the real PostgreSQL-compatible schema and permission tests in
PGlite. These tests are not evidence of real sign-in or production email delivery.

`tests/browser/workspace-switch-smoke.mjs` uses local UI fixtures and blocks their
WebSocket traffic. It does not authenticate real users.

`tests/browser/recruitment-live.mjs` is an explicitly approved live audit. It creates
marked disposable Auth users, uses real password sign-in and browser form submission,
checks grant/revocation and client operations, and preserves baseline candidatures.
Credentials are retained only in process memory. Artifact manifests contain fixture
IDs and results, never passwords, tokens or the server key. The audit must be
completed through cleanup before stopping; a failed run records any protected test
Super Admin so it can be safely retired by the next approved run.

Production signup/recovery email delivery still requires a configured verified SMTP
provider. Test users created through the admin API do not verify that email flow.

References: [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security)
and [Supabase RBAC](https://supabase.com/docs/guides/api/custom-claims-and-role-based-access-control-rbac).
