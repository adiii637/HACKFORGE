import app from './app.js';
import { config } from './config/env.js';
import { logger } from './utils/logger.js';

const server = app.listen(config.port, config.host, () => {
  logger.info(`HackForge API Gateway listening on http://${config.host}:${config.port} (${config.nodeEnv})`);
  logger.info(`Routing table initialized for 8 business microservices.`);
});

// Guard against macOS AirPlay Receiver (ControlCenter/AirTunes) intercepting localhost:5000:
// On macOS, localhost resolves to ::1 (IPv6). If only 127.0.0.1 is bound, AirTunes catches
// ::1:5000 and responds with HTTP 403 Forbidden. Binding ::1 explicitly ensures localhost:5000
// always routes to HackForge API Gateway.
let ipv6Server = null;
if (config.host === '127.0.0.1' || config.host === 'localhost') {
  try {
    ipv6Server = app.listen(config.port, '::1', () => {
      logger.info(`HackForge API Gateway also listening on http://[::1]:${config.port} (macOS IPv6 loopback guard)`);
    });
    ipv6Server.on('error', (err) => {
      logger.warn(`API Gateway IPv6 listener notification: ${err.message}`);
    });
  } catch (err) {
    logger.warn(`Could not start IPv6 listener on port ${config.port}: ${err.message}`);
  }
}

const handleShutdown = (signal) => {
  logger.info(`Received ${signal}. Shutting down API Gateway gracefully...`);
  server.close(() => {
    if (ipv6Server) {
      ipv6Server.close(() => {
        logger.info('API Gateway server closed.');
        process.exit(0);
      });
    } else {
      logger.info('API Gateway server closed.');
      process.exit(0);
    }
  });

  setTimeout(() => {
    logger.error('Forced gateway shutdown due to timeout.');
    process.exit(1);
  }, 5000);
};

process.on('SIGINT', () => handleShutdown('SIGINT'));
process.on('SIGTERM', () => handleShutdown('SIGTERM'));

export default server;
