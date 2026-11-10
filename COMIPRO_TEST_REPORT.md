# Comipro Operations Test Report - 2026-10-18

## Release Checks - 2026-10-19

55 tests passed after repeatable-migration, partially installed schema, restored-role-trigger and maximum-brief checks. Local production build and final Vercel build passed; final Vercel output contains 170 routes. TypeScript passed; lint has zero errors and ten existing image warnings. Production dependency audit found zero known vulnerabilities. The local audit passed 66 route and 30 responsive checks. All 15 negative API checks passed against the published production main domain.

Live PostgreSQL role-scoped workflows for profile bootstrap/role protection, orders/history, deduplicated client/admin messages, saved services, support reply and recruitment submission succeeded in a rolled-back transaction. This does not certify live password login, email delivery, OAuth consent, or multi-browser WebSocket transport. See [the current release record](COMIPRO_RELEASE_2026-10-19.md) for precise release scope and remaining gates. Prior results below describe earlier builds.

## Latest Follow-Up: Admin Switch and Missing Recruitment Module

- 55 automated tests passed, zero failures. Added a disposable PostgreSQL test for installing recruitment without unrelated platform migrations, rerunning the access migration, public settings readability, anonymous application denial and denied client settings updates.
- Local build, TypeScript and Vercel build passed with 169 generated pages. Lint: zero errors, ten existing image warnings. An intermediate test-helper TypeScript annotation and SQL dollar-quote delimiter were corrected before the successful final checks/live installation.
- Five local workspace-switch browser fixtures passed: desktop EN admin, mobile FR admin, client with forged admin signup metadata, blocked AR admin and unavailable-profile fail-closed state. These are deliberately isolated UI fixtures, not real live logins; no fixture tokens were sent to production. Screenshots: `tests/browser/artifacts/admin-switch-1440.jpg` and `admin-switch-390.jpg`.
- Five header checks and 15 recruitment regression checks passed against the current local build. Recruitment browser success responses remain fixtures, not live applications.
- Genuine live SQL inspection found the recruitment schema absent. After the scoped installation, read-only SQL under the existing admin identity confirmed `is_admin=true`, one readable settings row, zero members, zero applications, and no anonymous application SELECT grant. No live application, email, account or order was created as a test.
- No claim of a newly verified full browser sign-in, application submission, SMTP delivery or published referral journey. The original broad platform live-verification gates below remain open beyond this focused repair.

## Evidence Levels

- Baseline before this operations pass: 50 unit/PostgreSQL tests passed.
- Final expanded unit/PostgreSQL suite: 54 passed, zero failed, including the owner-bootstrap adjustment.
- Static TypeScript: passed as part of the final current-source production build.
- Final ESLint: zero errors, ten image-delivery warnings. Two intermediate React effect lint errors were corrected without disabling rules.
- Final current-source production build: passed with 169 generated pages, including the new customer and messaging routes.

## Verified Database Behavior

The disposable PGlite/PostgreSQL harness executes the real Comipro schema and migrations, switches database roles, and uses distinct authenticated UUIDs for two customers and an administrator. This is database authorization testing, not three browser sessions or a live Supabase transport test.

- Customer A persists a message; an identical retry returns the same message ID and emits only one notice.
- Reusing its request key with different text is rejected.
- Empty/oversized content and raw-table empty message insertion are rejected.
- Customer B cannot read Customer A's order, messages or history, send into that conversation, mark its messages read or obtain its unread count.
- Admin reads the message and marks received messages read; admin reply persists and is visible to Customer A, not Customer B.
- Client read counts become one for a new reply and return to zero after acknowledgment.
- Existing legacy direct message INSERT remains usable, while senders cannot forge recipient read receipts.
- Existing order tests cover initial-state forgery, legal/stale transitions, atomic history/notices/audit and rollback on notification failure.
- Existing recruitment tests verify real database persistence, idempotency, candidate privacy, audited status updates and membership/referral isolation.

## Unit Coverage

Pagination/filter schemas reject invalid pages, malformed UUIDs/cursors and oversized messages. Auth configuration/error classification distinguishes missing configuration, bad credentials, unconfirmed email, throttling and network failures. Public configuration rejects secret-prefixed/service-role credentials. Message merging preserves stable IDs, chronological ordering and read updates without duplicates.

## Browser Checks

`tests/browser/operations-smoke.mjs` checks service scrolling at 360/390/430/1440px, service search/type/category/country controls, contained page width, and filters scrolling offscreen. It also verifies localized invalid-credential versus network-failure UI in EN/FR/AR using intercepted **failure fixtures only**. It does not simulate successful credentials or claim real sign-in.

`tests/browser/api-negative-smoke.mjs` includes unauthorized message GET/POST/PATCH and CRM GET plus cross-origin denial; none of its requests should create records. Existing route/header/recruitment smoke tests remain available.

Completed browser runs against the preceding operations build: 7 operations checks, 66 public-route checks, 30 responsive checks, 15 negative API checks, 15 recruitment checks and 5 header checks passed. Recruitment success responses were fixtures, not live submissions. Screenshots and route results are under the ignored `tests/browser/artifacts` directory.

The final current-source build also passed all 15 negative API checks and all 7 operations checks: four viewport/filter/scroll journeys and three localized credential/network-failure journeys. Chromium touch/iPhone-sized viewports are not a physical iPhone/Safari test.

## Live Verification Gates

| Journey | Result | Remaining evidence |
| --- | --- | --- |
| Public auth endpoint connectivity | Local configured project `/auth/v1/settings` returned 200 without printing URL/key values. | Not a credential/session test. |
| Valid login, refresh, logout, recovery, OAuth callbacks | NOT VERIFIED | Isolated staging environment and approved test accounts; provider redirect settings. |
| WebSocket order changes across sessions | NOT VERIFIED | Applied staging migrations, publication and actual admin/client sessions. |
| Customer/admin live messaging and reconnect delivery | NOT VERIFIED | Actual transport delivery/read counts across staging sessions; deliberately do not infer this from subscription creation. |
| CRM search/detail/pagination with real staging rows | NOT VERIFIED | Admin staging session; unauthorized HTTP/database checks are separate evidence. |
| Recruitment submissions/admin review in staging | NOT VERIFIED | Staging server credential, applied migrations and test-only submission. |

No production Auth accounts, customer records, payment or email workflows were modified as tests. The full requested definition of done remains open until these live gates pass.
