import app from "./app.js";
import { config } from "./config/env.js";
import { logger } from "./utils/logger.js";
import { connectDB, disconnectDB } from "./config/database.js";
import { startConsumer, stopConsumer } from "./config/kafkaConsumer.js";

let server;

async function start() {
  await connectDB();
  await startConsumer();

  server = app.listen(config.port, () => {
    logger.info(`${config.serviceName} listening on port ${config.port} (${config.nodeEnv})`);
  });
}

const handleShutdown = async (signal) => {
  logger.info(`Received ${signal}. Shutting down ${config.serviceName} gracefully...`);

  await stopConsumer();
  await disconnectDB();

  if (server) {
    server.close(() => {
      logger.info(`${config.serviceName} closed.`);
      process.exit(0);
    });
  } else {
    process.exit(0);
  }

  setTimeout(() => {
    logger.error("Forced shutdown due to timeout.");
    process.exit(1);
  }, 5000);
};

process.on("SIGINT", () => handleShutdown("SIGINT"));
process.on("SIGTERM", () => handleShutdown("SIGTERM"));

start().catch((err) => {
  logger.error(`Startup failure: ${err.message}`, err);
  process.exit(1);
});

export default app;
