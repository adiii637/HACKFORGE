import app from './app.js';
import { config } from './config/env.js';
import { logger } from './utils/logger.js';

const server = app.listen(config.port, config.host, () => {
  logger.info(`HackForge API Gateway listening on http://${config.host}:${config.port} (${config.nodeEnv})`);
  logger.info(`Routing table initialized for 8 business microservices.`);
});

const handleShutdown = (signal) => {
  logger.info(`Received ${signal}. Shutting down API Gateway gracefully...`);
  server.close(() => {
    logger.info('API Gateway server closed.');
    process.exit(0);
  });

  setTimeout(() => {
    logger.error('Forced gateway shutdown due to timeout.');
    process.exit(1);
  }, 5000);
};

process.on('SIGINT', () => handleShutdown('SIGINT'));
process.on('SIGTERM', () => handleShutdown('SIGTERM'));

export default server;
