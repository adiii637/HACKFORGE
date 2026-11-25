import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';

export function authenticate(req, res, next) {
  // Strip any client-spoofed identity headers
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
    req.authHeader = authHeader;
    next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      message: err.name === 'TokenExpiredError' ? 'Access token expired' : 'Invalid access token',
    });
  }
}
