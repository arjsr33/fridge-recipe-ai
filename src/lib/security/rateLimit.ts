type RateLimitBucket = {
  count: number;
  resetAt: number;
};

export type RateLimitResult = {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
};

const DEFAULT_REQUEST_LIMIT = 10;
const DEFAULT_WINDOW_MS = 60_000;
const MAX_TRACKED_CLIENTS = 10_000;
const buckets = new Map<string, RateLimitBucket>();

function parsePositiveInteger(
  value: string | undefined,
  fallback: number,
  maximum: number,
) {
  const parsedValue = Number.parseInt(value ?? "", 10);

  if (!Number.isFinite(parsedValue) || parsedValue <= 0) {
    return fallback;
  }

  return Math.min(parsedValue, maximum);
}

function pruneBuckets(now: number) {
  buckets.forEach((bucket, key) => {
    if (bucket.resetAt <= now) {
      buckets.delete(key);
    }
  });

  while (buckets.size >= MAX_TRACKED_CLIENTS) {
    const oldestKey = buckets.keys().next().value;

    if (typeof oldestKey !== "string") {
      break;
    }

    buckets.delete(oldestKey);
  }
}

function getClientIdentifier(request: Request) {
  const forwardedFor = request.headers.get("x-forwarded-for");
  const clientIp =
    forwardedFor?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "unknown";

  return clientIp.slice(0, 128);
}

export function checkRateLimit(request: Request): RateLimitResult {
  const now = Date.now();
  const limit = parsePositiveInteger(
    process.env.RATE_LIMIT_REQUESTS,
    DEFAULT_REQUEST_LIMIT,
    1_000,
  );
  const windowMs = parsePositiveInteger(
    process.env.RATE_LIMIT_WINDOW_MS,
    DEFAULT_WINDOW_MS,
    60 * 60_000,
  );
  const key = getClientIdentifier(request);
  let bucket = buckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    if (buckets.size >= MAX_TRACKED_CLIENTS) {
      pruneBuckets(now);
    }

    bucket = {
      count: 0,
      resetAt: now + windowMs,
    };
    buckets.set(key, bucket);
  }

  bucket.count += 1;

  return {
    allowed: bucket.count <= limit,
    limit,
    remaining: Math.max(limit - bucket.count, 0),
    resetAt: bucket.resetAt,
  };
}
