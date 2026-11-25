import app from "./app.js";
import { config } from "./config/env.js";
import { logger } from "./utils/logger.js";

const server = app.listen(config.port, () => {
  logger.info(`${config.serviceName} listening on port ${config.port} (${config.nodeEnv})`);
});

const handleShutdown = (signal) => {
  logger.info(`Received ${signal}. Shutting down ${config.serviceName} gracefully...`);
  server.close(() => {
    logger.info(`${config.serviceName} closed.`);
    process.exit(0);
  });

  setTimeout(() => {
    logger.error("Forced shutdown due to timeout.");
    process.exit(1);
  }, 5000);
};

process.on("SIGINT", () => handleShutdown("SIGINT"));
process.on("SIGTERM", () => handleShutdown("SIGTERM"));

export default server;
