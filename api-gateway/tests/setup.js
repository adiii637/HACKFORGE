/**
 * Gateway Phase 3 Auth Middleware Tests
 *
 * Tests the gatewayAuth middleware directly (no real downstream services needed).
 * Uses the gateway's Express app in-process via Supertest.
 *
 * IMPORTANT: These tests use Supertest against the gateway app.
 * Protected routes in the gateway are verified to return 401 when no token is provided.
 * Public routes (register, login, refresh) must remain accessible without a token.
 */
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-key-32-chars-minimum';
process.env.JWT_ISSUER = 'hackforge-auth-service';
process.env.JWT_AUDIENCE = 'hackforge-platform';
