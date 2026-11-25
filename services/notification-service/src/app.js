import express from "express";
import healthRoutes from "./routes/health.routes.js";
import notificationRoutes from "./routes/notification.routes.js";
import { notFound } from "./middleware/notFound.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { logger } from "./utils/logger.js";

const app = express();

app.use(express.json());

app.use((req, res, next) => {
  const start = Date.now();
  res.on("finish", () => {
    const duration = Date.now() - start;
    logger.http(req, res, duration);
  });
  next();
});

// Health check endpoint
app.use("/", healthRoutes);

// Notification routes: mounted at /notifications and / (for gateway path-rewriting)
app.use("/notifications", notificationRoutes);
app.use("/", notificationRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
