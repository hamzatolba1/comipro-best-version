import { publicAuthConfigured } from "@/lib/auth/public-config";

export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!publicAuthConfigured(url, key)) {
    return Response.json({ providers: [] }, { status: 503 });
  }
  try {
    const response = await fetch(`${url}/auth/v1/settings`, {
      headers: { apikey: key! },
      signal: AbortSignal.timeout(3000),
      next: { revalidate: 60 },
    });
    if (!response.ok) throw new Error("Provider settings unavailable");
    const settings = await response.json();
    const providers = ["google", "apple"].filter(
      (provider) => settings.external?.[provider] === true,
    );
    return Response.json({ providers }, {
      headers: { "Cache-Control": "public, max-age=60" },
    });
  } catch {
    return Response.json({ providers: [] }, { status: 503 });
  }
}
