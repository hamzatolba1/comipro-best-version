# Backup and Recovery

## Supabase

- Enable daily backups for production.
- Enable point-in-time recovery when order/payment volume justifies it.
- Export migrations before launch and after every schema change.

## Media

- Use Cloudinary or Supabase Storage lifecycle policies.
- Keep private media in private buckets with signed URLs.
- Maintain a recovery process for public gallery/menu images.

## Rollback

- Application rollback: use Vercel deployment history.
- Database rollback: restore from Supabase backup or apply a reviewed compensating migration.
- Payment rollback: never delete financial records; adjust state through audited refund/cancellation records.
