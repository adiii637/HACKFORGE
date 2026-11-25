import express from 'express';
import healthRoutes from './routes/health.routes.js';
import aiRoutes from './routes/ai.routes.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';
import { logger } from './utils/logger.js';

const app = express();

app.use(express.json({ limit: '50kb' }));
app.use(express.urlencoded({ extended: false }));

app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    logger.http(req, res, duration);
  });
  next();
});

// Health check routes
app.use('/', healthRoutes);

// AI capability routes (mounted at /ai and / for gateway routing compatibility)
app.use('/ai', aiRoutes);
app.use('/', aiRoutes);

// 404 & Centralized Error Handling
app.use(notFound);
app.use(errorHandler);

export default app;
