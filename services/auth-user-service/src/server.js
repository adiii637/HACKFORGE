import app from './app.js';
import { config } from './config/env.js';
import { connectDB } from './config/database.js';

const HOST = process.env.HOST || '127.0.0.1';

async function startServer() {
  // Connect to MongoDB before accepting any requests
  await connectDB();

  app.listen(config.port, HOST, () => {
    console.log(`[${config.serviceName}] listening on http://${HOST}:${config.port}`);
    console.log(`[${config.serviceName}] ENV: ${config.nodeEnv}`);
  });
}

startServer();
