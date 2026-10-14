type RateLimitOptions = {
  key: string;
  limit: number;
  windowMs: number;
};

type Bucket = {
  count: number;
  resetAt: number;
};

const memoryBuckets = new Map<string, Bucket>();

export function getClientIp(request: Request) {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    return forwardedFor.split(",")[0]?.trim() || "unknown";
  }

  return request.headers.get("x-real-ip") || "unknown";
}

export async function rateLimit({ key, limit, windowMs }: RateLimitOptions) {
  const now = Date.now();
  const redisUrl = process.env.RATE_LIMIT_REDIS_REST_URL;
  const redisToken = process.env.RATE_LIMIT_REDIS_REST_TOKEN;
  if (redisUrl && redisToken) {
    try {
      const script = "local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('PEXPIRE',KEYS[1],ARGV[1]) end; return {n,redis.call('PTTL',KEYS[1])}";
      const response = await fetch(redisUrl, {
        method: "POST", headers: { Authorization: `Bearer ${redisToken}`, "Content-Type": "application/json" },
        body: JSON.stringify(["EVAL",script,"1",`comipro:limit:${key}`,String(windowMs)]),
        signal: AbortSignal.timeout(3000), cache: "no-store",
      });
      if (!response.ok) throw new Error("Rate limit unavailable");
      const data = await response.json();
      if (!Array.isArray(data.result) || data.result.length !== 2) throw new Error("Invalid rate limit response");
      const [count, ttl] = data.result.map(Number);
      if (!Number.isFinite(count) || !Number.isFinite(ttl)) throw new Error("Invalid rate limit response");
      return { allowed: count <= limit, remaining: Math.max(0,limit-count), resetAt: now+Math.max(0,ttl) };
    } catch {
      return { allowed: false, remaining: 0, resetAt: now+windowMs };
    }
  }
  if (memoryBuckets.size >= 10000) {
    for (const [entry, value] of memoryBuckets) if (value.resetAt <= now) memoryBuckets.delete(entry);
    if (memoryBuckets.size >= 10000) return { allowed: false, remaining: 0, resetAt: now+windowMs };
  }
  const bucket = memoryBuckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    memoryBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: limit - 1, resetAt: now + windowMs };
  }

  if (bucket.count >= limit) {
    return { allowed: false, remaining: 0, resetAt: bucket.resetAt };
  }

  bucket.count += 1;
  return { allowed: true, remaining: limit - bucket.count, resetAt: bucket.resetAt };
}
