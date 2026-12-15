interface RateLimitBucket {
  timestamps: number[];
}

const buckets = new Map<string, RateLimitBucket>();

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

/**
 * Sliding-window server-side rate limiter for public enquiry & auth endpoints.
 */
export function checkRateLimit(params: {
  key: string;
  maxRequests: number;
  windowMs: number;
  now?: number;
}): RateLimitResult {
  const now = params.now ?? Date.now();
  const cutoff = now - params.windowMs;
  const existing = buckets.get(params.key) ?? { timestamps: [] };
  const recent = existing.timestamps.filter((t) => t > cutoff);

  if (recent.length >= params.maxRequests) {
    const oldestInWindow = recent[0] ?? now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldestInWindow + params.windowMs - now) / 1000));
    buckets.set(params.key, { timestamps: recent });
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  recent.push(now);
  buckets.set(params.key, { timestamps: recent });

  // Periodic pruning so memory stays bounded
  if (buckets.size > 5000) {
    for (const [k, v] of buckets.entries()) {
      if (v.timestamps.every((t) => t <= cutoff)) {
        buckets.delete(k);
      }
    }
  }

  return {
    allowed: true,
    remaining: Math.max(0, params.maxRequests - recent.length),
    retryAfterSeconds: 0,
  };
}

export function resetRateLimiterForTests(): void {
  buckets.clear();
}
