import { createBrowserClient } from "@supabase/ssr";
import { publicAuthConfigured } from "@/lib/auth/public-config";

export function isAuthConfigured() {
  return publicAuthConfigured(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!isAuthConfigured()) {
    // Keep public rendering available, but never send credentials to a fallback endpoint.
    return createBrowserClient("https://unconfigured.invalid", "unconfigured", {
      isSingleton: false,
      global: {
        fetch: async () => {
          throw new TypeError("Authentication configuration unavailable");
        },
      },
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
  }

  return createBrowserClient(url!, anonKey!);
}
