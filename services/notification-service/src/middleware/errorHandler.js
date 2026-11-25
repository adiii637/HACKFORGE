import { logger } from "../utils/logger.js";
import { config } from "../config/env.js";

export const errorHandler = (err, req, res, next) => {
  if (err.name === 'CastError') {
    return res.status(404).json({
      success: false,
      message: 'Notification not found or invalid identifier format',
    });
  }

  logger.error(`Unhandled error: ${err.message}`, err);

  const statusCode = err.statusCode || (res.statusCode >= 400 ? res.statusCode : 500);

  res.status(statusCode).json({
    success: false,
    message: statusCode === 500 && config.nodeEnv === "production"
      ? "Internal server error"
      : err.message || "An unexpected error occurred",
  });
};
