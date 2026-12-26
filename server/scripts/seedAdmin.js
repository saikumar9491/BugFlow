import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import User from '../models/User.js';
import { logger } from '../utils/logger.js';

async function seedAdmin() {
  const name = env.ADMIN_NAME.trim();
  const email = env.ADMIN_EMAIL.trim().toLowerCase();
  const password = env.ADMIN_PASSWORD;

  if (!name || !email || !password) {
    logger.error(
      'Missing required env vars: ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD must be set in server/.env.'
    );
    process.exit(1);
  }

  if (password.length < 8) {
    logger.error('ADMIN_PASSWORD must be at least 8 characters long.');
    process.exit(1);
  }

  await connectDB(env.activeMongoUri);

  try {
    const existing = await User.findOne({ email });
    if (existing) {
      logger.info(`Admin account already exists for ${email} (role: ${existing.role}).`);
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    await User.create({
      name,
      email,
      passwordHash,
      role: 'admin',
      jobTitle: 'Project Manager / Admin',
      isActive: true,
    });

    logger.info(`Initial admin account created successfully for ${email}.`);
  } finally {
    await disconnectDB();
  }
}

seedAdmin().catch((err) => {
  logger.error('Failed to seed admin user:', err.message);
  process.exit(1);
});
