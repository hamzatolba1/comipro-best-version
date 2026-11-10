const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export function assertSameOrigin(request: Request) {
  if (SAFE_METHODS.has(request.method)) return null;

  const appUrl = process.env.NEXT_PUBLIC_SITE_URL;
  const origin = request.headers.get("origin");
  if (request.headers.get("sec-fetch-site") === "cross-site") {
    return Response.json({ error: "Request origin is not allowed." }, { status: 403 });
  }
  if (!origin) return null;

  const allowedOrigins = new Set<string>([new URL(request.url).origin]);
  if (appUrl) {
    try {
      allowedOrigins.add(new URL(appUrl).origin);
    } catch {
      // A bad optional canonical URL must not disable same-origin protection.
    }
  }

  if (!allowedOrigins.has(origin)) {
    return Response.json({ error: "Request origin is not allowed." }, { status: 403 });
  }

  return null;
}

export function getIdempotencyKey(request: Request, fallbackPrefix: string) {
  const value = request.headers.get("idempotency-key")?.trim();
  if (value && /^[a-zA-Z0-9:_-]{12,120}$/.test(value)) return value;
  return `${fallbackPrefix}:${crypto.randomUUID()}`;
}

export function publicSafeError(message = "Something went wrong. Please try again.") {
  return Response.json({ error: message }, { status: 500 });
}
