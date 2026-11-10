# Comipro Database Changes - 2026-10-18

## Production Update - 2026-10-19

The missing `20261014_comipro_security_and_recruitment_media.sql`, `20261018_order_integrity.sql`, `20261018_realtime_operations.sql` and new `20261018_release_alignment.sql` were applied together in a transaction with lock and statement timeouts. The 20261014 migration now supports reruns and the existing account-enabled helper. Alignment adds missing legacy service columns, restores the profile guard trigger and supplies required grants/policies. No base-schema reset or unrelated project migration was run. A subsequent welcome-message length fix was submitted as a function replacement; its maximum-brief case passed the disposable integration suite, but its later live recheck was interrupted by browser timeouts.

A genuine production database smoke transaction succeeded under client, admin and service roles for profiles, orders, timeline, messages, support, saved services and recruitment. Its fixtures were rolled back. This supersedes historical statements below that no remote changes were made. See [the current release record](COMIPRO_RELEASE_2026-10-19.md) for remaining verification limits.

## Subsequent Live Recruitment Repair

The user reported the live recruitment admin configuration error. Read-only production inspection found no `recruitment%` relations/functions and no `account_enabled(uuid)`, while `is_admin(uuid)` already existed. To fix only this missing module, the reviewed `20261013_recruitment.sql`, new `20261018_recruitment_module_access.sql`, and `20261015_public_recruitment_applications.sql` were applied in a single transaction with lock/statement timeouts, followed by a PostgREST schema-cache reload. Unrelated platform, order and messaging migrations were not replayed. No existing profiles, orders, messages, application records, passwords or roles were changed.

The new access migration creates `account_enabled` only if missing and explicitly restores recruitment-only least-privilege grants. It is safe to rerun and leaves an existing helper definition untouched. A fresh-module PGlite test covers this path without relying on unrelated platform migrations, including anonymous application denial and client settings-update denial.

Live read-only verification under the existing admin identity: `is_admin=true`, one visible settings row, zero members, zero applications, and anonymous SELECT on applications denied. These are genuine empty workspaces, not manufactured data. Membership/referral publication remains draft until the administrator supplies its required content. Recruitment media-storage/email-sync changes from the broader 20261014 migration were not applied by this focused repair. The historical notes below describe the earlier repair pass.

## Safety and Source of Truth

No remote schema, records, Auth users, buckets or publication were changed in this repair pass. The existing `profiles`, `orders`, `messages`, `order_events`, `notifications`, `support_tickets`, and recruitment tables remain authoritative. No competing customer or conversation tables were created. Orders remain the conversation boundary, including the existing service-owner participant rule.

## Apply to Staging First

Inspect the target project and deployed migration history before applying anything. Use a separate staging Supabase project and reviewed SQL migration process. Never run unrelated Crave/Piscine migrations, reset the database, or blindly reapply the base schema to an existing project.

For a new, empty **staging** project, the Comipro schema sequence exercised by the PostgreSQL integration harness is:

1. `supabase_schema.sql`
2. `database/migrations/20260722_platform_hardening.sql`
3. `database/migrations/20261013_recruitment.sql`
4. `database/migrations/20261014_comipro_security_and_recruitment_media.sql`
5. `database/migrations/20261015_public_recruitment_applications.sql`
6. `database/migrations/20261018_order_integrity.sql`
7. `database/migrations/20261018_realtime_operations.sql`

For an existing project, apply **only missing, reviewed migrations** after comparing its actual schema. The PGlite harness supplies Supabase-style default grants; it is not proof of your deployed grants. Confirm the real roles/grants separately.

## New Operations Migration

`20261018_realtime_operations.sql` is transaction-wrapped and intended to be rerunnable. It adds:

- Nullable `messages.request_key` and unique `(sender_id, request_key)` for retried messages, preserving historical null-key records.
- Message history/unread, order-event history and profile directory indexes. Index creation can take locks on large tables; assess production size and maintenance timing before promotion.
- `can_message_order(uuid)`: active profile plus verified database ownership, existing service-owner participation, or actual admin role. No browser-supplied role or customer ID is trusted.
- `send_order_message(uuid,text,uuid)`: validates actor, membership, body bounds and stable retry keys; returns the persisted row. Reused keys with different conversation/content are rejected.
- BEFORE INSERT message validation: sender ownership, membership, 1-5000 characters, server timestamp, initial unread state. Older clients retain their existing permitted INSERT contract; they cannot bypass validation.
- AFTER INSERT notification trigger: persisted non-sensitive notice with message/order IDs. No message body is copied into notifications. Duplicate retries do not insert a row or another notice. Nested order welcome inserts keep the existing order-notification flow.
- `mark_order_messages_read(uuid,uuid)`: validates the conversation and server-stored cutoff message; updates only recipient messages.
- Restricted recipient UPDATE RLS for the existing read-column grant. Clients cannot edit message bodies, senders or timestamps, or mark their own sent messages as read by the recipient.
- `order_unread_counts(uuid[])`: authorized counts for at most 100 requested conversations; other customers' records are not returned.
- Owner-session bootstrap support in the existing `prevent_client_role_changes` trigger: only a genuine database-owner SQL session or an existing admin can change roles/block status. An authenticated or PostgREST service-role session is not a database-owner session. No trigger/RLS disabling is needed to initialize a staging admin.
- Idempotently adds `orders`, `order_events`, `messages`, `notifications` to **existing** `supabase_realtime`, if present. It does not create a replacement publication, publish profiles/candidates, alter replica identity, or broaden SELECT grants.

All RPCs revoke PUBLIC execution and grant only authenticated execution where required. Trigger functions are not publicly executable. RLS remains enabled. Existing restricted read-column grants and private table policies are retained.

## Publication Verification

Run this read-only query in the target staging project's SQL Editor after the reviewed migration:

```sql
select pubname, schemaname, tablename
from pg_publication_tables
where pubname = 'supabase_realtime'
  and schemaname = 'public'
  and tablename in ('orders','order_events','messages','notifications');
```

Expect four rows. If no `supabase_realtime` publication exists, resolve Realtime setup with the project owner first; the migration deliberately does not invent/replace it. Verify Realtime is enabled in the actual Supabase project, its RLS evaluation works, and the CSP allows the configured HTTPS/WSS origin. The app listens only for INSERT/UPDATE, not DELETE payloads.

## Staging Accounts

Create two dedicated client test accounts and one dedicated admin test account through the approved staging Auth process. In the staging database-owner SQL Editor, verify the intended admin profile UUID before setting that single profile's role to admin. Do not infer admin from signup metadata, expose credentials, disable the guard or modify a production customer's role as a test. Existing admins can use the existing authorized user-management controls for subsequent admins.

## Recovery and Rollout

1. Take an appropriate schema/data backup before production changes; test migrations on staging first.
2. Apply missing migrations before deploying the new RPC-dependent messaging/order handlers.
3. Verify old-client message INSERT/read compatibility and new-client RPC flows before promotion.
4. If an application deployment fails, roll back the application first. Leave additive nullable columns/indexes/functions in place; do not drop message/history records or reset tables to roll back.
5. If the new trigger/function itself needs repair, use a reviewed forward migration. Do not remove ownership/validation guards or broaden grants as an emergency workaround.

Local PostgreSQL tests verify three-role message isolation, read receipts, idempotency, existing recruitment persistence and transactional order transitions. They do not exercise Supabase's WebSocket/WAL delivery or prove that any remote migration is applied.
