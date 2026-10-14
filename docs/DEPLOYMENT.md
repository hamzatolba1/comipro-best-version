# Deployment

## Vercel

1. Connect the repository to Vercel.
2. Set environment variables from `.env.example`.
3. Deploy with `npx vercel --prod --yes`.
4. Verify:
   - `/`
   - `/services`
   - `/login`
   - `/forgot-password`
   - `/reset-password`
   - `/track-order`
   - `/contact`
   - `/admin/login`

## Supabase Redirect URLs

Add these URLs in Supabase Auth settings:

- `https://your-domain.com/auth/callback`
- `https://your-domain.com/reset-password`
- `https://your-domain.com/login`
- `http://localhost:3000/auth/callback`
- `http://localhost:3000/reset-password`

## Official Domain

When `comipro.ma` is ready:

1. Add it in Vercel domains.
2. Set `NEXT_PUBLIC_SITE_URL=https://comipro.ma`.
3. Redeploy.
4. Update Supabase redirect URLs.
5. Confirm `robots.txt` and `sitemap.xml` use the official domain.

## Rollback

Use Vercel deployment history to promote the previous known-good deployment. For database changes, keep migrations reversible where practical and avoid destructive edits without backups.
