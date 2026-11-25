import express from 'express';
import healthRoutes from './routes/health.routes.js';
import teamRoutes from './routes/team.routes.js';
import workspaceRoutes from './routes/workspace.routes.js';
import taskRoutes from './routes/task.routes.js';
import milestoneRoutes from './routes/milestone.routes.js';
import submissionRoutes from './routes/submission.routes.js';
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

// Workspace, Task, and Milestone routes
app.use('/workspaces', workspaceRoutes);
app.use('/workspaces', taskRoutes);
app.use('/workspaces', milestoneRoutes);
app.use('/workspaces', submissionRoutes);

// Team routes: Mounted both at /teams and / (for gateway prefix stripping)
app.use('/teams', teamRoutes);
app.use('/', teamRoutes);

// 404 & Centralized Error Handling
app.use(notFound);
app.use(errorHandler);

export default app;
