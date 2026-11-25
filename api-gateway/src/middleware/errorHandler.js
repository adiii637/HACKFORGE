import { logger } from '../utils/logger.js';
import { config } from '../config/env.js';

export const errorHandler = (err, req, res, next) => {
  logger.error(`Gateway error: ${err.message}`, err);

  const statusCode = err.statusCode || (res.statusCode >= 400 ? res.statusCode : 500);

  res.status(statusCode).json({
    success: false,
    message: statusCode === 500 && config.nodeEnv === 'production'
      ? 'Internal gateway error'
      : err.message || 'An unexpected gateway error occurred',
  });
};
