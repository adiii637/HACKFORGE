import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';

/**
 * Public routes that NEVER require a JWT at the Gateway layer.
 * These are matched as prefix strings against the full inbound path.
 *
 * Trust boundary note:
 *   The auth-user-service independently verifies tokens on its own protected endpoints.
 *   The Gateway verification is an additional security layer, not the only one.
 *   This is called "defense in depth" — if the Gateway is misconfigured, the downstream
 *   service still enforces its own authentication.
 */
const PUBLIC_ROUTES = [
  { path: '/api/auth/register', method: 'POST' },
  { path: '/api/auth/login', method: 'POST' },
  { path: '/api/auth/refresh', method: 'POST' },
  { path: '/health', method: null },     // null = any method
  { path: '/api/health', method: null },
];

function isPublicRoute(req) {
  // 1. All microservice health probes are public
  if (req.path === '/health' || req.path.endsWith('/health')) {
    return true;
  }

  // 2. Auth service public endpoints
  if (
    req.method === 'POST' &&
    (req.path === '/api/auth/register' ||
      req.path === '/api/auth/login' ||
      req.path === '/api/auth/refresh')
  ) {
    return true;
  }

  // 3. Hackathon public discovery endpoints (GET only, except bookmarks)
  if (req.method === 'GET' && req.path.startsWith('/api/hackathons')) {
    if (req.path.includes('/bookmarks')) {
      return false; // Bookmark management requires authentication
    }
    return true;
  }

  // 4. Team public discovery endpoints (GET only, except user-specific views)
  if (req.method === 'GET' && req.path.startsWith('/api/teams')) {
    if (
      req.path === '/api/teams/my' ||
      req.path.includes('/join-requests') ||
      req.path.includes('/invitations')
    ) {
      return false; // User-specific team state requires authentication
    }
    return true;
  }

  // 5. GitHub OAuth callback (browser redirect with code & state)
  if (req.method === 'GET' && req.path.startsWith('/api/integrations/github/callback')) {
    return true;
  }

  // 6. GitHub public skill evidence discovery
  if (req.method === 'GET' && req.path.startsWith('/api/integrations/github/skills')) {
    return true;
  }

  return false;
}

/**
 * Gateway-level JWT verification middleware.
 *
 * For public routes: passes through immediately.
 * For protected routes:
 *   1. Strips any client-supplied x-user-* headers (injection prevention).
 *   2. Reads the Authorization: Bearer <token> header.
 *   3. Verifies the JWT using the same secret as the auth service.
 *   4. On success: injects verified x-user-id and x-user-role headers for downstream services.
 *   5. On failure: returns 401 immediately — request never reaches downstream service.
 */
export function gatewayAuthMiddleware(req, res, next) {
  // Always strip client-supplied identity headers before any processing
  delete req.headers['x-user-id'];
  delete req.headers['x-user-role'];
  delete req.headers['x-user-email'];

  // Non-API routes (e.g. /health, /non-existent) and explicitly public routes pass through
  if (!req.path.startsWith('/api') || isPublicRoute(req)) {
    return next();
  }

  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Access token required.',
      code: 'TOKEN_MISSING',
    });
  }

  const token = authHeader.slice(7);

  try {
    const decoded = jwt.verify(token, config.jwtAccessSecret, {
      issuer: config.jwtIssuer,
      audience: config.jwtAudience,
    });

    // Inject verified identity headers — downstream services can trust these
    // because they are set only AFTER successful JWT verification
    req.headers['x-user-id'] = decoded.sub;
    req.headers['x-user-role'] = decoded.role;

    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Access token has expired.',
        code: 'TOKEN_EXPIRED',
      });
    }

    return res.status(401).json({
      success: false,
      message: 'Invalid access token.',
      code: 'TOKEN_INVALID',
    });
  }
}
