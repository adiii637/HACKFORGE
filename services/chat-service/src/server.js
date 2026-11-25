import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import app from './app.js';
import { config } from './config/env.js';
import { connectDB, disconnectDB } from './config/database.js';
import { initializeSocket } from './socket/chatSocket.js';
import { logger } from './utils/logger.js';

const HOST = process.env.HOST || '127.0.0.1';

const httpServer = createServer(app);

const io = new SocketIOServer(httpServer, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true,
  },
  pingTimeout: 60000,
  pingInterval: 25000,
});

// Initialize Socket.IO event handlers
initializeSocket(io);

async function startServer() {
  await connectDB();

  httpServer.listen(config.port, HOST, () => {
    logger.info(`${config.serviceName} listening on http://${HOST}:${config.port} (${config.nodeEnv})`);
    logger.info(`Socket.IO server ready`);
  });
}

const handleShutdown = async (signal) => {
  logger.info(`Received ${signal}. Shutting down ${config.serviceName} gracefully...`);
  io.close();
  await disconnectDB();

  httpServer.close(() => {
    logger.info(`${config.serviceName} closed.`);
    process.exit(0);
  });

  setTimeout(() => {
    logger.error('Forced shutdown due to timeout.');
    process.exit(1);
  }, 5000);
};

process.on('SIGINT', () => handleShutdown('SIGINT'));
process.on('SIGTERM', () => handleShutdown('SIGTERM'));

startServer();

export { httpServer, io };
