import express from 'express';
import healthRoutes from './routes/health.routes.js';
import githubRoutes from './routes/github.routes.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';
import { logger } from './utils/logger.js';

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    logger.http(req, res, duration);
  });
  next();
});

// Health routes
app.use('/', healthRoutes);

// GitHub Integration routes
app.use('/integrations', githubRoutes);
app.use('/', githubRoutes);

// 404 & Centralized Error Handling
app.use(notFound);
app.use(errorHandler);

export default app;
