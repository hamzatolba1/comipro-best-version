# Recruitment Email Operations

## Deployment Boundary

This implementation is local until separately authorized. Apply migrations in order:

1. Existing release migrations through 20261019.
2. `20261023_opportunities_portal.sql`.
3. `20261023_recruitment_email_delivery.sql`.

Coordinate migration and application deployment. The old sender cannot process
application-targeted jobs. The new sender requires the new RPCs and snapshots.
Do not apply only half of this release to production.

## Server Configuration

Names only; store values in the intended deployment's server environment:

- `NEXT_PUBLIC_SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `EMAIL_PROVIDER` set to `resend`
- `RESEND_API_KEY`
- `SMTP_FROM` using a provider-verified sender
- `NEXT_PUBLIC_SITE_URL` using the site's HTTPS origin, not a callback/path
- `RESEND_WEBHOOK_SECRET` for signed delivery tracking

Configure a Resend webhook to POST to `/api/webhooks/resend`. Supported events:
`email.sent`, `email.delivered`, `email.delivery_delayed`, `email.bounced`,
`email.complained`, `email.failed`, `email.suppressed`. The signing secret is not the
Resend API key. The endpoint verifies the raw bytes and signature timestamp before
parsing. Only minimal event IDs, provider IDs, types and times are retained.

Supabase Auth owns address confirmation and password recovery. Configure verified
custom SMTP in Supabase separately; these application variables do not configure
Auth SMTP or remove its built-in service limits. No live provider delivery was
performed or certified by the local automated tests.

## Status and Retry Semantics

- Applications and approvals persist transactionally with a durable outbox job.
- Snapshots are captured when the event occurs. Internal notes and claim secrets
  are never added to mail. No second membership/approval operation runs on retry.
- Complete provider payload is stored before the first send. Same job ID, body,
  sender and recipient are reused even after a template/configuration change.
- `status=sent` means the provider API accepted a request and returned its ID.
  It does NOT certify delivery. `delivery_status=delivered` requires a verified
  delivery webhook and means receipt by the destination mail server, not reading.
- Retryable timeouts/429/5xx and selected configuration HTTP failures retain the
  same provider idempotency key. Nonretryable rejection ends automatic attempts.
- At most five attempts, within 23 hours of the first attempt. Manual retries do
  not reset either limit. Stale processing leases can be reclaimed after 5 minutes.
- Worker claims five messages at a time. Current draining is after-response on
  relevant actions and explicit admin POST processing. There is no autonomous cron
  configured yet; operations must not assume automatic draining without traffic.
- Messages with ambiguous legacy attempts and no stored request are quarantined
  (`legacy_payload_unavailable`), not automatically resent with a new body.
- Historical accepted messages without provider tracking remain marked as sent
  with delivery unconfirmed (`legacy_delivery_untracked`); they are not resent.
- Recipient mismatch cancels the job rather than delivering account information
  to an old email address. Accepted/delivered/bounced/complained messages are never
  reset by the retry control.
- Signed duplicate events are idempotent. A delivery event arriving before the
  worker records acceptance is retained and reconciled. Late lower-priority events
  cannot overwrite delivery or negative final outcomes.

## Permissions and Diagnostics

Queue API requires `email.manage` from the authoritative database capability helper.
Members and recruitment managers cannot claim jobs or forge delivery events.
Authenticated queue column grants deliberately exclude snapshots/provider bodies.
The operational UI lists only identifiers, states and safe diagnostic codes.

GET works without a configured email provider so administrators can still see
saved jobs and exact missing environment names. Sending/retrying stays disabled
until required configuration exists. A `queue_unavailable` response is a database/
migration failure, distinct from missing provider configuration. Never show or log
provider bodies, API keys, recipient payloads or signatures as diagnostics.

## Local Checks

- `npm test`: PostgreSQL migration/RLS/lifecycle plus domain/provider/webhook tests.
- `npm run typecheck`, `npm run lint`, `npm run build`.
- `node tests/browser/email-queue-smoke.mjs` after build: isolated actual component
  with mocked API responses, FR/AR at 320/375/390/430/1440px. Not live authentication
  or delivery evidence. Browser executable can be set with `BROWSER_EXECUTABLE`.

Verified on 23 October 2026: 85 automated tests passed, TypeScript passed, build
passed, lint passed with 10 existing image warnings, full/production dependency
audits returned zero findings, and all 10 isolated queue UI configurations passed.

## References

- [Resend sending API](https://resend.com/docs/api-reference/emails/send-email)
- [Raw-body webhook verification](https://resend.com/docs/webhooks/verify-webhooks-requests)
- [Resend event meanings](https://resend.com/docs/webhooks/event-types)
- [Upstream Next image security advisory](https://github.com/advisories/GHSA-2464-fhr4-w9xw)
- [Upstream Next cache security advisory](https://github.com/advisories/GHSA-673q-mjm6-r5xr)

Current installed Svix 2.8 source verifies signatures without returning parsed
JSON. This implementation parses the same raw body after successful verification;
it does not rely on older documentation implying verify returns a parsed object.
