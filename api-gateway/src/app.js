import express from 'express';
import cookieParser from 'cookie-parser';
import healthRoutes from './routes/health.routes.js';
import proxyRoutes from './routes/proxy.routes.js';
import { gatewayAuthMiddleware } from './middleware/gatewayAuth.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';
import { logger } from './utils/logger.js';

const app = express();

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
