import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    // Return a dummy client or handle it to avoid build crashes
    return createBrowserClient(
      "https://placeholder.supabase.co",
      "sb_placeholder_key"
    );
  }

  return createBrowserClient(url, anonKey);
}
