import express from 'express';
import healthRoutes from './routes/health.routes.js';
import hackathonRoutes from './routes/hackathon.routes.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';
import { logger } from './utils/logger.js';

const app = express();

app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: false }));

// Request logging middleware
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

// Hackathon routes: Mounted at root (gateway strips /api/hackathons -> /)
app.use('/hackathons', hackathonRoutes);
app.use('/', hackathonRoutes);

// 404 & Centralized Error Handling
app.use(notFound);
app.use(errorHandler);

export default app;
