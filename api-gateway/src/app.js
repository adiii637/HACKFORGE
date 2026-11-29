import express from 'express';
import cookieParser from 'cookie-parser';
import healthRoutes from './routes/health.routes.js';
import proxyRoutes from './routes/proxy.routes.js';
import { gatewayAuthMiddleware } from './middleware/gatewayAuth.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';
import { logger } from './utils/logger.js';

const app = express();

// ─── Security Headers & CORS ──────────────────────────────────────────────────
app.use((req, res, next) => {
  const origin = req.headers.origin;
  const configuredOrigins = process.env.CORS_ALLOWED_ORIGINS
    ? process.env.CORS_ALLOWED_ORIGINS.split(',').map((o) => o.trim())
    : ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:5174', 'http://127.0.0.1:5174', 'http://localhost:3000'];

  if (origin && (configuredOrigins.includes(origin) || process.env.NODE_ENV !== 'production')) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Content-Type, Authorization, x-test-bypass-rate-limit, x-test-rate-limit'
    );
  }

  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');

  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

// ─── Cookie Parser ────────────────────────────────────────────────────────────
// Required to parse refresh token cookie when the gateway itself needs to inspect it.
app.use(cookieParser());

// ─── Gateway Request Logging ──────────────────────────────────────────────────
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    logger.http(req, res, duration);
  });
  next();
});

// ─── Gateway-Native Health Routes (no proxying, no auth) ─────────────────────
app.use('/', healthRoutes);
app.use('/api', healthRoutes);

// ─── JWT Authentication Gate ──────────────────────────────────────────────────
// Runs before all proxy routes.
// Public routes pass through. Protected routes require a valid Bearer JWT.
// Client-supplied x-user-* headers are stripped here before forwarding.
app.use(gatewayAuthMiddleware);

// ─── Reverse Proxy Routes to Downstream Microservices ─────────────────────────
// Proxy middleware handles streaming body itself, so no global express.json()
// is placed before proxyRoutes, avoiding stream consumption bugs.
app.use(proxyRoutes);

// ─── Fallback JSON parser for gateway-only routes ─────────────────────────────
app.use(express.json());

// ─── 404 & Centralized Error Handling ────────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

export default app;
