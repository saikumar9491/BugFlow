import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import User from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export function getJwtSecret() {
  if (env.JWT_SECRET) return env.JWT_SECRET;
  if (env.isTest) {
    return 'bugflow-ai-test-jwt-secret-key-min-32-chars';
  }
  throw new AppError(
    'Server misconfiguration: JWT_SECRET is not set in environment variables.',
    500
  );
}

export function signToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
    },
    getJwtSecret(),
    { expiresIn: env.JWT_EXPIRES_IN }
  );
}

export const authenticate = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    throw new AppError('Authentication required. Please log in.', 401);
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new AppError('Authentication token is missing.', 401);
  }

  const payload = jwt.verify(token, getJwtSecret());
  const user = await User.findById(payload.sub);

  if (!user) {
    throw new AppError('User associated with this token no longer exists.', 401);
  }

  if (!user.isActive) {
    throw new AppError('Your account has been deactivated. Contact an administrator.', 403);
  }

  req.user = user;
  next();
});
