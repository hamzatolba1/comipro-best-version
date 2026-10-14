# Deployment Checklist

## Vercel

- Configure production and preview environment variables separately.
- Protect previews when admin flows are exposed.
- Use non-production Supabase, Stripe, Resend and WhatsApp credentials for previews.
- Run CI before deployment: typecheck, tests, lint and build.

## Database

- Backup production before destructive migrations.
- Apply migrations to staging first.
- Never reset production data.
- Keep production seed data limited to verified Comipro services, supported countries, admin bootstrap records, and required settings.

## Recovery

- Roll back failed application deployments from Vercel.
- Restore database from Supabase backups or PITR when enabled.
- Re-run idempotent migrations only after confirming their state.
