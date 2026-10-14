# Security

## Protected Areas

- `/dashboard/*` requires an authenticated, unblocked user.
- `/admin/*` requires an authenticated, unblocked admin profile.
- Admin route handlers call server-side role verification.

## Public Inputs

Public routes that accept input must validate and rate-limit requests:

- `/api/track-order`
- `/api/contact`
- future support guest forms
- future upload endpoints

## Data Exposure Rules

- Public tracking returns only reference, service title, status, service type, country, and timestamps.
- Private messages, payment proof, internal notes, addresses, files, and user profile details require login.
- Admin activity must be logged for sensitive changes.

## Secrets

Never commit:

- Supabase service-role keys
- OAuth client secrets
- Apple private keys
- SMTP or email provider secrets
- database passwords

Rotate any secret that was pasted into a chat, screenshot, support ticket, or shared document.

## Upload Security Plan

Before enabling file uploads:

- use private Supabase Storage buckets
- randomize object paths
- validate extension and MIME type
- cap file size
- block executable formats
- generate signed URLs only after authorization
- add retention/deletion workflows
- document virus scanning adapter points
