type Entry = { count: number; resetAt: number };

const buckets = new Map<string, Entry>();

/**
 * Small in-memory fixed-window limiter. Good enough for a single-instance
 * school site; for multi-instance deployments back this with Redis/Upstash.
 */
export function rateLimit(key: string, limit: number, windowMs: number): { ok: boolean; retryAfter: number } {
  const now = Date.now();
  const entry = buckets.get(key);

  if (!entry || entry.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, retryAfter: 0 };
  }

  entry.count += 1;
  if (entry.count > limit) {
    return { ok: false, retryAfter: Math.ceil((entry.resetAt - now) / 1000) };
  }
  return { ok: true, retryAfter: 0 };
}

/** Best-effort client IP from proxy headers. */
export function clientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim();
  return headers.get("x-real-ip") ?? "unknown";
}

/**
 * Clear an attempt bucket after a successful sign-in, so routine staff logins
 * never count towards the failed-attempt lockout.
 */
export function clearRateLimit(key: string): void {
  buckets.delete(key);
}

// Periodically drop expired buckets so the map cannot grow unbounded.
if (typeof setInterval === "function") {
  const timer = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of buckets) {
      if (entry.resetAt <= now) buckets.delete(key);
    }
  }, 10 * 60 * 1000);
  if (typeof timer === "object" && "unref" in timer) timer.unref();
}
