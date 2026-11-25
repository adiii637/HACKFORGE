import express from 'express';
import healthRoutes from './routes/health.routes.js';
import matchingRoutes from './routes/matching.routes.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';
import { logger } from './utils/logger.js';

const app = express();

app.use(express.json());

app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    logger.http(req, res, duration);
  });
  next();
});

// Health probe
app.use('/', healthRoutes);

// Matching routes mounted at /matching and / (for API Gateway path rewriting)
app.use('/matching', matchingRoutes);
app.use('/', matchingRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
