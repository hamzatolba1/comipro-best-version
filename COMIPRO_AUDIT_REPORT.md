# Comipro Audit - 2026-10-18

> Current status, production link, verification and remaining launch requirements: [2026-10-19 release record](COMIPRO_RELEASE_2026-10-19.md). The sections below retain the earlier audit history.

Source: existing Next.js App Router repository; no production data modified.

## Operations Pass - Current Findings

- P1 confirmed: services filter container was `sticky top-16 z-30` at every breakpoint, with multiple stacked rows. Changed to normal document flow, constrained the tabs' horizontal scrolling and labelled controls. Browser checks passed at 360/390/430/1440px.
- P1 confirmed: latest Vercel variable-name inspection still showed URL/key only for Production/Development, not Preview. The public auth factory used a placeholder Supabase endpoint when absent. New fail-fast configuration handling never submits credentials to a fallback host, distinguishes configuration/network/credential errors and rejects privileged credentials in public configuration/builds. Local configured Auth settings endpoint responds 200; a real successful login is NOT yet verified.
- P1 confirmed missing functionality: no admin order-conversation inbox; customer chat had no delivery subscription or paginated history. Added a shared inbox, authorized send/read RPCs, unread counts, retry deduplication, pagination and notification persistence. Live transport remains a staging gate.
- P2 confirmed: customer orders loaded unbounded rows, used a guessed linear progress strip rather than actual history, and did not subscribe to status changes. Now paginated, with persisted, timestamped visible history, scoped subscriptions and focus/reconnect/poll catch-up.
- P2 confirmed missing module: user-access cards were capped at 100 with no CRM detail view. New `/admin/customers` and `/admin/customers/[id]` use guarded, paginated profile/order queries and real support/history data. No duplicate customer database or email-based recruitment joining.
- P2 confirmed: admin metric failures appeared as valid zeros; active-user metric included unrelated admin/blocked profiles. Failed counts are now distinguishable and active-customer counts are filtered correctly.
- Existing recruitment applications workspace already supports search/filter/sort/pagination/detail/notes/status history with secure APIs. Preserved it rather than creating another recruitment database; live staging verification still required.

Current gates: user is configuring a separate staging project. Remote migrations, valid Auth sessions, actual WebSocket delivery across admin/two-customer browser sessions, live CRM rows and recruitment persistence must be verified there. No production data or security settings were changed in this operations pass. See `COMIPRO_DATABASE_CHANGES.md`, `COMIPRO_TEST_REPORT.md`, and `COMIPRO_DEPLOYMENT_REPORT.md`.

## Baseline

- Unit/database suite: 44 passing, zero failing.
- TypeScript: passing.
- ESLint: zero errors, 11 existing unoptimized-image warnings.
- Production build: passing (165 generated pages); final repaired build also passed.
- Supabase live inspection: unavailable in this chat; repository policies are not proof of deployed policies.

## Prioritized Findings

| Priority | Evidence | Finding | Remediation |
| --- | --- | --- | --- |
| P1 | orders INSERT RLS in schema/hardening migrations | Owner-only inserts do not constrain initial order/payment state. Direct Supabase writes bypass API checks. | Add and test database-side insert guard; live migration remains a deployment gate. |
| P1 | api/admin/orders PATCH | Status, history, notifications and audit are separate writes. Partial failure can report success. | Atomic transition RPC and integration coverage required. |
| P2 | api/orders, api/track-order, admin mutation routes | Malformed/null/wrongly typed JSON can produce 500 responses; no bounded streamed body parsing. | Shared parser and runtime schemas. |
| P2 | api/contact | Truthy non-boolean consent is accepted. | Require literal boolean true. |
| P2 | dashboard/messages | Conversation search is unwired; stale fetches can replace another conversation. | Search, cancellation and explicit error states required. |
| P2 | reset-password, dashboard/profile, track-order | Rejected asynchronous operations can leave busy states; recovery code can be reused after refresh. | Guard asynchronous lifecycle and recovery initialization. |
| P2 | layout metadata | Inherited homepage canonical and unsupported language query alternates. | Route-specific SEO and language-query review. |
| P2 | api/orders | Retries can duplicate orders; payment proof accepts unsafe URL schemes. | Database-backed idempotency and URL validation. |
| P3 | lint output | Eleven plain image elements lack Next image delivery optimization. | Review per-image requirements; not an authorization issue. |
| P2 | full npm audit | Five high development-dependency entries through braces/micromatch/fast-glob/Next ESLint plugin. Runtime-only audit is clean. | Do not force an incompatible Next ESLint downgrade; track an upstream-compatible fix. |

## Execution Checklist

- [x] Inspect instructions, routes, schemas, API patterns and package configuration.
- [x] Record baseline tests, lint and types.
- [x] Add bounded request parsing, strict consent/types/URLs and tested initial-order guard.
- [x] Add transactional order transitions, conflict checks and retry-key uniqueness (local tests).
- [ ] Repair client async flows and conversation races.
- [x] Public/anonymous browser coverage: 64 routes, 30 viewport checks, header keyboard/language scenarios.
- [x] Final local regression suite, TypeScript, production build and whitespace diff check.
- [ ] Authenticated staging browser flows, complete translation/accessibility/performance coverage.
- [x] Deploy and verify a public client-review preview after user resolved account permission; keep production unchanged.
- [ ] Resolve database/environment prerequisites and verify authenticated workflows before production promotion.

## External Gates

Existing Vercel linkage is preserved. API recheck confirms the previous preview is BLOCKED by commit-author/project permission. Domain API confirms `comipro-best-version.vercel.app`. Environment-name check confirms public Supabase variables only for Production/Development; no Preview variables and no server-only service credential. Live migration state, email configuration and Realtime policies remain unverified. No live customer submissions, payments, emails or database changes were performed as tests.

This is an initial audit, not a claim that every route or integration is verified.

## Client Preview Update

User-authorized direct Vercel deployment `dpl_68CxvGG9UXugyP9NsnL7irrJKHMY` reached READY on 2026-10-18. Public review URL: https://comipro-best-version-h8j3795jl-comipros-projects.vercel.app . The user specifically approved a deployment-domain-only public exception. Six key public routes returned 200 without a Vercel login redirect. Existing production was not promoted/replaced. Database configuration, migrations and signed-in workflows remain outstanding; this is not a production-readiness signoff.
