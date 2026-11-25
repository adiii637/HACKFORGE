import express from 'express';
import healthRoutes from './routes/health.routes.js';
import chatRoutes from './routes/chat.routes.js';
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

app.use('/', healthRoutes);

// Chat REST routes (mounted at root and /chat for gateway compatibility)
app.use('/chat', chatRoutes);
app.use('/', chatRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
