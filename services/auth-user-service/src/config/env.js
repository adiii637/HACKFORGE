import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load service-local .env first, then root .env fallback
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../../../.env') });

/**
 * Fail-fast validation for required security configuration.
 * If JWT secret or any required credential is missing in production,
 * the service must refuse to start rather than operating insecurely.
 */
function requireEnv(key, fallbackInDev) {
  const value = process.env[key];
  if (!value) {
    if (process.env.NODE_ENV === 'production') {
      console.error(`[CONFIG FATAL] Required environment variable "${key}" is not set. Service startup aborted.`);
      process.exit(1);
    }
    return fallbackInDev;
  }
  return value;
}

export const config = {
  serviceName: 'auth-user-service',
  port: parseInt(process.env.AUTH_USER_PORT || process.env.PORT || '5001', 10),
  nodeEnv: process.env.NODE_ENV || 'development',

  // --- Database ---
  mongoUri:
    process.env.AUTH_USER_DB_URI ||
    'mongodb://hackforge_admin:hackforge_secret_pass@localhost:27018/hackforge_auth_user?authSource=admin',

  // --- JWT Access Token ---
  jwtAccessSecret: requireEnv('JWT_SECRET', 'dev-jwt-secret-change-in-production-must-be-32-chars'),
  jwtAccessExpiresIn: process.env.ACCESS_TOKEN_EXPIRES_IN || '15m',
  jwtIssuer: process.env.JWT_ISSUER || 'hackforge-auth-service',
  jwtAudience: process.env.JWT_AUDIENCE || 'hackforge-platform',

  // --- Refresh Token ---
  refreshTokenExpiryDays: parseInt(process.env.REFRESH_TOKEN_EXPIRES_DAYS || '7', 10),

  // --- bcrypt ---
  bcryptSaltRounds: parseInt(process.env.BCRYPT_SALT_ROUNDS || '12', 10),

  // --- Cookie ---
  cookiePath: '/api/auth',
  cookieSecure: process.env.NODE_ENV === 'production',
  cookieSameSite: process.env.NODE_ENV === 'production' ? 'Strict' : 'Lax',
};
