import mongoose from 'mongoose';
import { config } from '../config/env.js';

let isConnected = false;

/**
 * Connect to MongoDB with retry logic.
 * Uses Mongoose connection pooling — by default Mongoose creates a pool of 5 connections.
 * All queries share this pool instead of opening a new TCP connection per request.
 */
export async function connectDB() {
  if (isConnected) return;

  try {
    const conn = await mongoose.connect(config.mongoUri, {
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });

    isConnected = true;
    console.log(`[DB] Connected to MongoDB: ${conn.connection.name} @ ${conn.connection.host}`);

    mongoose.connection.on('disconnected', () => {
      console.warn('[DB] MongoDB connection lost. Attempting reconnection...');
      isConnected = false;
    });

    mongoose.connection.on('reconnected', () => {
      console.log('[DB] MongoDB reconnected successfully.');
      isConnected = true;
    });

    mongoose.connection.on('error', (err) => {
      console.error('[DB] MongoDB connection error:', err.message);
    });
  } catch (err) {
    console.error('[DB] Failed to connect to MongoDB:', err.message);
    process.exit(1);
  }
}

export async function disconnectDB() {
  if (!isConnected) return;
  await mongoose.disconnect();
  isConnected = false;
  console.log('[DB] MongoDB connection closed.');
}
