import bcrypt from 'bcryptjs';
import User, { PUBLIC_REGISTER_ROLES } from '../models/User.js';
import { signToken } from '../middleware/auth.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const BCRYPT_SALT_ROUNDS = 12;

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role, jobTitle } = req.body;

  // Defense-in-depth: never allow self-registration as admin even if validator changes.
  if (!PUBLIC_REGISTER_ROLES.includes(role)) {
    throw new AppError(
      'Public registration allows only developer or tester accounts.',
      403
    );
  }

  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

  const user = await User.create({
    name,
    email,
    passwordHash,
    role,
    jobTitle: jobTitle || '',
    lastLoginAt: new Date(),
  });

  const token = signToken(user);

  res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    token,
    user: user.toJSON(),
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    throw new AppError('Invalid email or password.', 401);
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
  if (!isPasswordValid) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (!user.isActive) {
    throw new AppError('Your account has been deactivated. Contact an administrator.', 403);
  }

  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });

  const token = signToken(user);

  res.status(200).json({
    success: true,
    message: 'Logged in successfully.',
    token,
    user: user.toJSON(),
  });
});

export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user.toJSON(),
  });
});

export const updateMe = asyncHandler(async (req, res) => {
  const allowedUpdates = {};
  if (req.body.name !== undefined) allowedUpdates.name = req.body.name;
  if (req.body.jobTitle !== undefined) allowedUpdates.jobTitle = req.body.jobTitle;
  if (req.body.avatar !== undefined) allowedUpdates.avatar = req.body.avatar;

  const user = await User.findByIdAndUpdate(req.user._id, allowedUpdates, {
    new: true,
    runValidators: true,
  });

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully.',
    user: user.toJSON(),
  });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+passwordHash');
  if (!user) {
    throw new AppError('User not found.', 404);
  }

  const matches = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!matches) {
    throw new AppError('Current password is incorrect.', 400);
  }

  if (currentPassword === newPassword) {
    throw new AppError('New password must be different from your current password.', 400);
  }

  user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_SALT_ROUNDS);
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Password updated successfully.',
  });
});

export const logout = asyncHandler(async (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
});
