# Contributing

## Local Workflow

1. Install dependencies with `npm install`.
2. Run `npm run typecheck`.
3. Run `npm run test:unit`.
4. Run `npm run lint`.
5. Run `npm run build`.

## Rules

- Do not add secrets to source control.
- Validate public input with Zod and database constraints.
- Recalculate prices server-side.
- Add or update RLS policies for private tables.
- Add tests for business logic changes.
- Keep public pages accessible by keyboard and compatible with reduced motion.

## Database Changes

Create versioned migrations in `database/migrations`. Validate in staging before production. Never run development seed scripts against production.
