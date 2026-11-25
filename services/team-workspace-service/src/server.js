import app from './app.js';
import { config } from './config/env.js';
import { connectDB, disconnectDB } from './config/database.js';
import { disconnectProducer } from './config/kafka.js';

const HOST = process.env.HOST || '127.0.0.1';

let server;

async function startServer() {
  await connectDB();

  server = app.listen(config.port, HOST, () => {
    console.log(`[${config.serviceName}] listening on http://${HOST}:${config.port}`);
    console.log(`[${config.serviceName}] ENV: ${config.nodeEnv}`);
  });
}

const handleShutdown = async (signal) => {
  console.log(`Received ${signal}. Shutting down ${config.serviceName} gracefully...`);
  await disconnectProducer();
  await disconnectDB();

  if (server) {
    server.close(() => {
      console.log(`[${config.serviceName}] closed.`);
      process.exit(0);
    });
  } else {
    process.exit(0);
  }

  setTimeout(() => {
    console.error('Forced shutdown due to timeout.');
    process.exit(1);
  }, 5000);
};

process.on('SIGINT', () => handleShutdown('SIGINT'));
process.on('SIGTERM', () => handleShutdown('SIGTERM'));

startServer();
