import app from './app.js';
import { config } from './config/env.js';
import { connectDB, disconnectDB } from './config/database.js';
import { logger } from './utils/logger.js';

const HOST = process.env.HOST || '127.0.0.1';

let server;

async function startServer() {
  await connectDB();

  server = app.listen(config.port, HOST, () => {
    logger.info(`[${config.serviceName}] listening on http://${HOST}:${config.port} (${config.nodeEnv})`);
  });
}

const handleShutdown = async (signal) => {
  logger.info(`Received ${signal}. Shutting down ${config.serviceName} gracefully...`);
  await disconnectDB();

  if (server) {
    server.close(() => {
      logger.info(`[${config.serviceName}] closed.`);
      process.exit(0);
    });
  } else {
    process.exit(0);
  }

  setTimeout(() => {
    logger.error('Forced shutdown due to timeout.');
    process.exit(1);
  }, 5000);
};

process.on('SIGINT', () => handleShutdown('SIGINT'));
process.on('SIGTERM', () => handleShutdown('SIGTERM'));

startServer();

export default server;
