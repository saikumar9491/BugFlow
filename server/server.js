import http from 'http';
import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { env } from './config/env.js';
import { logger } from './utils/logger.js';

const server = http.createServer(app);

async function startServer() {
  try {
    await connectDB(env.activeMongoUri);
  } catch (err) {
    logger.error(
      `Failed to connect to MongoDB (${env.activeMongoUri}). Server will exit.`,
      err.message
    );
    process.exit(1);
  }

  server.listen(env.PORT, () => {
    logger.info(
      `BugFlow AI server listening on http://localhost:${env.PORT} (${env.NODE_ENV})`
    );
  });
}

async function shutdown(signal) {
  logger.info(`${signal} received. Shutting down gracefully...`);
  server.close(async () => {
    await disconnectDB();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();
