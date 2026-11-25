import { verifyAccessToken } from '../utils/authUtils.js';

/**
 * JWT Authentication Middleware
 *
 * What is middleware?
 * In Express, middleware is a function that sits between the incoming request
 * and the final route handler. It runs in a chain: each middleware calls next()
 * to pass control to the next function in the chain.
 *
 * This middleware:
 *  1. Reads the Authorization header: "Bearer <token>"
 *  2. Verifies the JWT signature and claims (expiry, issuer, audience)
 *  3. If valid: attaches decoded payload to req.user and calls next()
 *  4. If invalid/expired: immediately responds with 401 and stops the chain
 *
 * Trust Boundary:
 *  The auth-user-service MUST verify JWTs independently and MUST NOT trust
 *  any identity headers injected by the client. Even if the API Gateway
 *  verifies the token and injects an x-user-id header, the service strips
 *  any client-supplied x-user-* headers and re-derives identity from the token.
 *  This prevents a scenario where someone bypasses the Gateway and calls the
 *  service directly with forged identity headers.
 */
export function authenticate(req, res, next) {
  try {
    // Strip any client-supplied user identity headers to prevent header injection attacks
    delete req.headers['x-user-id'];
    delete req.headers['x-user-role'];
    delete req.headers['x-user-email'];

    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Access token required. Use Authorization: Bearer <token>',
      });
    }

    const token = authHeader.slice(7); // Remove "Bearer " prefix

    // verifyAccessToken throws if token is invalid, expired, or tampered
    const decoded = verifyAccessToken(token);

    // Attach only the verified, trusted claims to the request
    req.user = {
      sub: decoded.sub,
      role: decoded.role,
    };

    // Inject trusted identity headers for downstream microservices
    // These are set AFTER verification, so they represent verified identity
    req.headers['x-user-id'] = decoded.sub;
    req.headers['x-user-role'] = decoded.role;

    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Access token has expired. Please refresh your session.',
        code: 'TOKEN_EXPIRED',
      });
    }

    if (err.name === 'JsonWebTokenError' || err.name === 'NotBeforeError') {
      return res.status(401).json({
        success: false,
        message: 'Invalid access token.',
        code: 'TOKEN_INVALID',
      });
    }

    // Unexpected error — pass to global error handler
    next(err);
  }
}

/**
 * Role-Based Access Control (RBAC) Middleware Factory
 *
 * Returns a middleware that only allows users whose role matches one of the
 * allowed roles. Must be used AFTER the authenticate middleware.
 *
 * Example: router.get('/admin-only', authenticate, requireRole('ADMIN'), handler)
 */
export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Authentication required.' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to access this resource.',
      });
    }

    next();
  };
}
