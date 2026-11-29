/**
 * Simple in-memory rate limiter for authentication endpoints.
 *
 * LIMITATION (documented per Phase 3 spec):
 * This implementation is process-local. In a horizontally scaled deployment
 * with multiple auth-service replicas, each instance maintains its own counter.
 * A proper distributed rate limiter would use Redis (planned in Phase 4+).
 * This is explicitly flagged as a known limitation in the Phase 3 report.
 */

const store = new Map();

const WINDOW_MS = 15 * 60 * 1000; // 15-minute sliding window
const isDevOrTest = process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'test';
const MAX_REQUESTS = isDevOrTest ? 1000 : 20; // Allow 1000 in dev/test to support E2E suites

function getKey(ip, endpoint) {
  return `${ip}:${endpoint}`;
}

function cleanup() {
  const now = Date.now();
  for (const [key, entry] of store.entries()) {
    if (now - entry.windowStart > WINDOW_MS) {
      store.delete(key);
    }
  }
}

// Prune old entries every 5 minutes to prevent unbounded memory growth.
// .unref() ensures this timer does not prevent the Node.js event loop from exiting.
const timer = setInterval(cleanup, 5 * 60 * 1000);
if (timer.unref) {
  timer.unref();
}

export function resetRateLimiter() {
  store.clear();
}

/**
 * Express middleware: applies rate limiting to the calling route.
 * Uses IP address from x-forwarded-for (set by our API Gateway) or req.ip.
 */
export function rateLimiter(maxRequests = MAX_REQUESTS, windowMs = WINDOW_MS) {
  const effectiveLimit = isDevOrTest ? 1000 : maxRequests;
  return (req, res, next) => {
    // In production, header-based bypass is strictly prohibited.
    // In dev or test environments, allow bypass for automated integration test suites.
    const isTestOrDev = process.env.NODE_ENV === 'test' || process.env.NODE_ENV === 'development';
    if (
      isTestOrDev &&
      req.headers['x-test-bypass-rate-limit'] === 'true' &&
      !req.headers['x-test-rate-limit']
    ) {
      return next();
    }

    const ip = req.headers['x-forwarded-for'] || req.ip || 'unknown';
    const endpoint = req.path;
    const key = getKey(ip, endpoint);
    const now = Date.now();

    let entry = store.get(key);

    if (!entry || now - entry.windowStart > windowMs) {
      entry = { windowStart: now, count: 1 };
    } else {
      entry.count += 1;
    }

    store.set(key, entry);

    if (entry.count > effectiveLimit) {
      res.setHeader('Retry-After', Math.ceil(windowMs / 1000));
      return res.status(429).json({
        success: false,
        message: 'Too many requests. Please try again later.',
      });
    }

    next();
  };
}
