# Opportunities Portal Audit - 2026-10-23

## Baseline

Continue the existing Next.js 16.4 / Supabase project. The brief references an old
protected preview. The established public production domain is
https://comipro-best-version.vercel.app; its verified 22 October release must not
be replaced with the old preview. Preserve the existing worktree and customer data.

## Verified Source Findings

1. `EmailQueue` is an outgoing-mail processor, not a pending-account directory.
   It has no persisted queue browser or configuration diagnostics. Its POST calls
   `sendRecruitmentAccountEmails`, which requires EMAIL_PROVIDER=resend,
   RESEND_API_KEY, SMTP_FROM, NEXT_PUBLIC_SITE_URL and the Supabase server key.
   Missing configuration becomes the generic `setup` message. The last release
   confirmed that no sender/provider had been configured; fresh remote inspection
   is required before attributing the current runtime failure to that alone.
2. `/recruitment` renders an error in both branches: `unavailable` when published,
   `configure` otherwise. Its publication flag belongs to the referral-video
   journey and requires video/privacy configuration. This is not a complete public
   opportunities portal, and should not be used as its sole open/closed setting.
3. The registration API checks schema availability, not whether registration is
   open. The Auth insert trigger and authenticated application RPC also lack the
   portal closure check. Fixing the button alone would leave a backend bypass.
4. Existing membership rows require an Auth identity and an existing membership
   number. Public applications need durable storage before account activation;
   they must not depend on sending an Auth email or grant member/admin privileges.
5. Admin mobile navigation is a long horizontal row beneath the fixed public
   navbar. Replace it with accessible searchable navigation; prevent nested header
   overlap and test 320/375/390/430px in French and Arabic.
6. The current four-role model is secure for recruitment-only access, but ordinary
   admins still have broad operational access. Explicit delegated capabilities
   need matching API, page and database enforcement, not only menu filtering.

## Prioritized Implementation

1. Add repeatable migrations and shared validation/capabilities. Preserve existing
   roles, memberships, corporate candidatures, orders and notifications.
2. Add a public membership application/status/verified-account claim workflow,
   persistent portal controls, published content and private resource access.
3. Connect member and admin screens, lifecycle decisions, safe audits and optional
   durable email notifications. Keep Supabase in charge of verification/recovery.
4. Expose queue/configuration/health honestly, with bounded idempotent retries and
   provider acceptance distinct from confirmed delivery.
5. Fix shared mobile navigation and localized portal/admin interactions.
6. Test database rules, direct unauthorized requests, frontend failures and real
   journeys; apply approved migrations and deploy through the existing Vercel
   project. Report external configuration gaps instead of fabricating success.

## Safety Boundaries

No production reset, reseeding, customer deletion or RLS disablement. No new Auth
provider or unverified email delivery claim. Portal opening is a persistent owner
decision, not a hardcoded workaround. Public corporate candidatures and referral
memberships remain distinct workflows. Real tests use disposable marked records
only with approval, and must finish cleanup.
