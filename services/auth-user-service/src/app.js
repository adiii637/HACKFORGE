import express from 'express';
import cookieParser from 'cookie-parser';
import healthRoutes from './routes/health.routes.js';
import authRoutes from './routes/auth.routes.js';
import userRoutes from './routes/user.routes.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';
import { logger } from './utils/logger.js';

const app = express();

// ─── Body Parsers ─────────────────────────────────────────────────────────────
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: false }));

// ─── Cookie Parser ────────────────────────────────────────────────────────────
// Required to read HttpOnly refresh token cookie from req.cookies
app.use(cookieParser());

// ─── Request Logging ──────────────────────────────────────────────────────────
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    logger.http(req, res, duration);
  });
  next();
});

// ─── Routes ───────────────────────────────────────────────────────────────────
// Health check (no auth required)
app.use('/', healthRoutes);

// Auth endpoints: /auth/register, /auth/login, /auth/refresh, /auth/logout, /auth/me
app.use('/auth', authRoutes);

// User profile endpoints: /users/profile, /users/skills
app.use('/users', userRoutes);

// ─── Error Handling ───────────────────────────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

export default app;
