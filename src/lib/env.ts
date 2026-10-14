const serverOnlyPrefixes = ["SUPABASE_SERVICE_ROLE_KEY", "STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET", "RESEND_API_KEY", "WHATSAPP_BUSINESS_TOKEN", "CAPTCHA_SECRET_KEY", "CRON_SECRET"];

export function validateEnvironment() {
  const missing: string[] = [];
  const isProduction = process.env.NODE_ENV === "production";

  if (isProduction) {
    for (const key of ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"]) {
      if (!process.env[key]) missing.push(key);
    }
  }

  for (const key of serverOnlyPrefixes) {
    if (key.startsWith("NEXT_PUBLIC_")) {
      throw new Error(`Server-only environment variable is incorrectly public: ${key}`);
    }
  }

  if (missing.length > 0) {
    throw new Error(`Missing required production environment variables: ${missing.join(", ")}`);
  }

  return { ok: true, checkedAt: new Date().toISOString() };
}
