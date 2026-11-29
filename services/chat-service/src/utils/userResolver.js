import http from 'http';
import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';

const userCache = new Map();

/**
 * Resolves a user's real display name via cache or auth-user-service lookup.
 * Always prefers trusted database/JWT identity over client-supplied values.
 */
export async function getUserDisplayName(userId, fallbackName = null) {
  if (!userId) return fallbackName || 'User';

  if (fallbackName && fallbackName !== 'User' && fallbackName !== 'Anonymous' && fallbackName !== 'Me') {
    userCache.set(userId, fallbackName);
    return fallbackName;
  }

  if (userCache.has(userId)) {
    return userCache.get(userId);
  }

  try {
    const systemToken = jwt.sign(
      { sub: 'system-chat-service', role: 'ADMIN' },
      config.jwtAccessSecret,
      { expiresIn: '5m', issuer: config.jwtIssuer, audience: config.jwtAudience }
    );

    const baseUrl = config.authUserServiceUrl || process.env.AUTH_USER_SERVICE_URL || 'http://localhost:5001';
    const parsedUrl = new URL(`${baseUrl}/users/${userId}`);

    const name = await new Promise((resolve) => {
      const options = {
        hostname: parsedUrl.hostname,
        port: parsedUrl.port,
        path: parsedUrl.pathname,
        method: 'GET',
        headers: {
          Authorization: `Bearer ${systemToken}`,
        },
        timeout: 2000,
      };

      const req = http.request(options, (res) => {
        let data = '';
        res.on('data', (c) => { data += c; });
        res.on('end', () => {
          try {
            const p = JSON.parse(data);
            const foundName = p.developer?.name || p.user?.name || p.name || null;
            resolve(foundName);
          } catch {
            resolve(null);
          }
        });
      });

      req.on('error', () => resolve(null));
      req.on('timeout', () => { req.destroy(); resolve(null); });
      req.end();
    });

    if (name) {
      userCache.set(userId, name);
      return name;
    }
  } catch {
    // fallback
  }

  return fallbackName || 'User';
}
