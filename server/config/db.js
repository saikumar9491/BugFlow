import mongoose from 'mongoose';
import { logger } from '../utils/logger.js';

const READY_STATE_LABELS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

export async function connectDB(uri) {
  if (!uri) {
    throw new Error('MongoDB connection URI is missing.');
  }

  mongoose.set('strictQuery', true);

  mongoose.connection.on('error', (err) => {
    logger.error('MongoDB connection error:', err.message);
  });

  mongoose.connection.on('disconnected', () => {
    logger.warn('MongoDB disconnected.');
  });

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
  });

  logger.info(`MongoDB connected: ${mongoose.connection.name}`);
  return mongoose.connection;
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

export function getDBStatus() {
  const state = mongoose.connection.readyState;
  return {
    state,
    status: READY_STATE_LABELS[state] ?? 'unknown',
    database: state === 1 ? mongoose.connection.name : null,
  };
}
