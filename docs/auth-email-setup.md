# COMIPRO Authentication Email Setup

COMIPRO uses Supabase Auth for account confirmation and password recovery.
Connect Resend as Supabase Auth's custom SMTP provider so these security emails
are sent by Resend and show **COMIPRO** as the sender. This is separate from the
application's recruitment/status-email sender, which calls the Resend API from
server-side code.

## Resend domain and SMTP

1. In Resend, add the sending domain and complete its verification using the DNS
   records Resend displays. Use a sender address on a domain that Resend reports
   as verified, such as `no-reply@comipro.ma` only after `comipro.ma` is verified.
2. Create a send-only Resend API key scoped to that verified domain. Do not paste
   the key into source code, a browser variable, or this document.
3. In Supabase, open **Authentication → Settings → SMTP Settings**, enable custom
   SMTP, and use:

   | Setting | Value |
   | --- | --- |
   | Host | `smtp.resend.com` |
   | Port | `465` |
   | Username | `resend` |
   | Password | The Resend API key, entered directly in Supabase |
   | Sender email | The verified address created above |
   | Sender name | `COMIPRO` |

   Keep email confirmations enabled. Configure rate limits and CAPTCHA in Supabase
   before opening public signup broadly.

## Supabase URL configuration

Set the production Site URL to the active production website. Until `comipro.ma`
is routed to this Vercel project, keep using the verified Vercel production URL.
Add these exact production redirect URLs to Supabase's allow list (the callback
URLs include the safe `next` paths used by the app). Add their `comipro.ma`
equivalents after its DNS cutover:

- `https://comipro-best-version.vercel.app/auth/callback?next=/dashboard`
- `https://comipro-best-version.vercel.app/auth/callback?next=/recruitment/dashboard`
- `https://comipro-best-version.vercel.app/auth/callback?next=/recruitment/reset-password`
- `https://comipro-best-version.vercel.app/reset-password`
- `https://comipro-best-version.vercel.app/recruitment/reset-password`
- `https://comipro.ma/auth/callback?next=/dashboard`
- `https://comipro.ma/auth/callback?next=/recruitment/dashboard`
- `https://comipro.ma/auth/callback?next=/recruitment/reset-password`
- `https://comipro.ma/reset-password`
- `https://comipro.ma/recruitment/reset-password`

The signup confirmation callback now returns clients to `/dashboard`. Recruitment
signup and recovery already use the same callback with their own safe next paths.

## Branded templates

In **Authentication → Email Templates**, set the following subjects and HTML.
Supabase substitutes `{{ .ConfirmationURL }}` with its signed, single-use
confirmation or recovery link; keep that variable intact.

### Confirm signup

Subject: `Confirm your COMIPRO account`

```html
<div style="margin:0;background:#111318;padding:32px 16px;font-family:Arial,sans-serif;color:#f4f5f7">
  <div style="max-width:560px;margin:0 auto;border:1px solid #2a2e38;border-radius:12px;background:#1b1e25;padding:32px">
    <p style="margin:0 0 24px;color:#20a05a;font-size:20px;font-weight:700;letter-spacing:2px">COMIPRO</p>
    <h1 style="margin:0 0 16px;font-size:24px">Confirm your email</h1>
    <p style="margin:0 0 24px;color:#bdc3cf;line-height:1.6">Confirm this email address to finish creating your COMIPRO account.</p>
    <a href="{{ .ConfirmationURL }}" style="display:inline-block;border-radius:8px;background:#208b50;padding:13px 20px;color:#fff;text-decoration:none;font-weight:700">Confirm email</a>
    <p style="margin:24px 0 0;color:#8b93a3;font-size:13px;line-height:1.6">If you did not create this account, you can ignore this message.</p>
  </div>
</div>
```

### Reset password

Subject: `Reset your COMIPRO password`

```html
<div style="margin:0;background:#111318;padding:32px 16px;font-family:Arial,sans-serif;color:#f4f5f7">
  <div style="max-width:560px;margin:0 auto;border:1px solid #2a2e38;border-radius:12px;background:#1b1e25;padding:32px">
    <p style="margin:0 0 24px;color:#20a05a;font-size:20px;font-weight:700;letter-spacing:2px">COMIPRO</p>
    <h1 style="margin:0 0 16px;font-size:24px">Reset your password</h1>
    <p style="margin:0 0 24px;color:#bdc3cf;line-height:1.6">We received a request to reset your COMIPRO password. Use the secure link below to choose a new one.</p>
    <a href="{{ .ConfirmationURL }}" style="display:inline-block;border-radius:8px;background:#208b50;padding:13px 20px;color:#fff;text-decoration:none;font-weight:700">Choose a new password</a>
    <p style="margin:24px 0 0;color:#8b93a3;font-size:13px;line-height:1.6">If you did not request a password reset, you can ignore this message. Your password will not change.</p>
  </div>
</div>
```

## App mail versus Auth mail

- Supabase Auth confirmation and recovery mail uses the SMTP settings above; it
  does not need `RESEND_API_KEY` in Vercel.
- Recruitment and membership status emails use the app's Resend API sender. For
  those messages, set `EMAIL_PROVIDER=resend`, `RESEND_API_KEY`, `SMTP_FROM` (the
  same verified sender), and `NEXT_PUBLIC_SITE_URL` in Vercel Production. Enter
  secrets directly in the relevant dashboard, never in chat or `NEXT_PUBLIC_*`.
- Run one test signup and one password reset, confirm the link returns to the
  right COMIPRO page, and inspect delivery in Resend before considering setup done.

Resend SMTP connection details: host `smtp.resend.com`, username `resend`, port
`465`; use a Resend API key as the SMTP password. The domain must be verified
before sending from its address.
