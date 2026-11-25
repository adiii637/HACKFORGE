import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';

export function authenticate(req, res, next) {
  // Strip client-supplied user headers at boundary
  delete req.headers['x-user-id'];
  delete req.headers['x-user-role'];

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required. Authorization header missing or malformed.',
    });
  }

  const token = authHeader.slice(7);
  try {
    const decoded = jwt.verify(token, config.jwtAccessSecret, {
      issuer: config.jwtIssuer,
      audience: config.jwtAudience,
    });

    req.user = {
      id: decoded.sub,
      role: decoded.role,
    };
    next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      message: err.name === 'TokenExpiredError' ? 'Access token expired' : 'Invalid access token',
    });
  }
}

export function optionalAuth(req, res, next) {
  delete req.headers['x-user-id'];
  delete req.headers['x-user-role'];

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    try {
      const decoded = jwt.verify(authHeader.slice(7), config.jwtAccessSecret, {
        issuer: config.jwtIssuer,
        audience: config.jwtAudience,
      });
      req.user = { id: decoded.sub, role: decoded.role };
    } catch {
      // Ignored for optional auth
    }
  }
  next();
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden: role "${req.user.role}" does not have required permissions`,
      });
    }
    next();
  };
}
