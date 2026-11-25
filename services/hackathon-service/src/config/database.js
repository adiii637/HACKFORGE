import mongoose from 'mongoose';
import { config } from './env.js';

let isConnected = false;

export async function connectDB() {
  if (isConnected) return;

  try {
    const conn = await mongoose.connect(config.mongoUri, {
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });

    isConnected = true;
    console.log(`[DB] Connected to MongoDB: ${conn.connection.name} @ ${conn.connection.host}`);
  } catch (err) {
    console.error('[DB] Failed to connect to MongoDB:', err.message);
    if (process.env.NODE_ENV !== 'test') {
      process.exit(1);
    }
  }
}

export async function disconnectDB() {
  if (!isConnected) return;
  await mongoose.disconnect();
  isConnected = false;
}
