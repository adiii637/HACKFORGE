/**
 * Jest test setup: set environment variables BEFORE any module imports.
 * This runs before the test suite due to Jest's module isolation.
 */
process.env.NODE_ENV = 'test';
process.env.AUTH_USER_DB_URI =
  process.env.AUTH_USER_TEST_DB_URI ||
  'mongodb://hackforge_admin:hackforge_secret_pass@localhost:27018/hackforge_auth_user_test?authSource=admin';
process.env.JWT_SECRET = 'test-jwt-secret-key-32-chars-minimum';
process.env.JWT_ISSUER = 'hackforge-auth-service';
process.env.JWT_AUDIENCE = 'hackforge-platform';
process.env.ACCESS_TOKEN_EXPIRES_IN = '15m';
process.env.REFRESH_TOKEN_EXPIRES_DAYS = '7';
process.env.BCRYPT_SALT_ROUNDS = '4'; // Low rounds for fast tests — NEVER use in production
