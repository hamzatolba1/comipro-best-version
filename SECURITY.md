# Comipro Security Policy

## Principles

Comipro is designed around least privilege, server-side authorization, explicit validation, auditability, and safe failure modes.

## Implemented Controls

- Supabase Auth remains the source of authentication.
- Admin pages call server-side admin checks before rendering.
- Order and admin APIs validate request shape before writing data.
- Public mutation endpoints use rate limiting and same-origin checks.
- Sensitive browser-provided values such as payment status, order status, roles, and admin permissions are checked server-side.
- Security headers are configured in `next.config.ts`.
- Comipro RLS policies are defined in `supabase_schema.sql` and hardened by `database/migrations/20260722_platform_hardening.sql`.
- Admin audit tables and notification tables are included in migrations.

## Secrets

Never commit real secrets. Server-only values such as `SUPABASE_SERVICE_ROLE_KEY`, Stripe secrets, Resend keys, WhatsApp tokens, CAPTCHA secrets and cron secrets must live in Vercel or Supabase environment management.

## Reporting

Report suspected vulnerabilities privately to the Comipro platform maintainer. Include affected route, reproduction steps, impact, and any relevant request IDs.

## Pre-Production Security Checklist

- Run all migrations in staging.
- Verify RLS policies with client, admin, and anonymous sessions.
- Verify no service-role key is exposed to browser code.
- Confirm admin users are assigned through a server-side bootstrap process.
- Configure Stripe webhook signature verification before enabling card payments.
- Configure CAPTCHA only for high-abuse public forms if needed.
- Enable Supabase backup/PITR according to the production plan.
