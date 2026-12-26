import User from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listUsers = asyncHandler(async (req, res) => {
  const { search = '', role, isActive, page = 1, limit = 20 } = req.query;

  const filter = {};
  if (role && ['admin', 'developer', 'tester'].includes(role)) {
    filter.role = role;
  }
  if (isActive === 'true') filter.isActive = true;
  if (isActive === 'false') filter.isActive = false;

  if (search.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [{ name: regex }, { email: regex }, { jobTitle: regex }];
  }

  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (safePage - 1) * safeLimit;

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(safeLimit),
    User.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    users,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    },
  });
});

export const listProjectCandidates = asyncHandler(async (_req, res) => {
  const users = await User.find({ isActive: true })
    .select('name email role avatar jobTitle')
    .sort({ name: 1 });

  res.status(200).json({
    success: true,
    users,
  });
});

export const updateUserRole = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { role } = req.body;

  const target = await User.findById(id);
  if (!target) {
    throw new AppError('User not found.', 404);
  }

  if (target._id.equals(req.user._id) && role !== 'admin') {
    throw new AppError('You cannot remove your own administrator role.', 400);
  }

  if (target.role === 'admin' && role !== 'admin') {
    const adminCount = await User.countDocuments({ role: 'admin', isActive: true });
    if (adminCount <= 1) {
      throw new AppError('Cannot demote the last active administrator.', 400);
    }
  }

  target.role = role;
  await target.save();

  res.status(200).json({
    success: true,
    message: `User role updated to ${role}.`,
    user: target.toJSON(),
  });
});

export const updateUserStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { isActive } = req.body;

  const target = await User.findById(id);
  if (!target) {
    throw new AppError('User not found.', 404);
  }

  if (target._id.equals(req.user._id) && !isActive) {
    throw new AppError('You cannot deactivate your own account.', 400);
  }

  if (target.role === 'admin' && !isActive) {
    const adminCount = await User.countDocuments({ role: 'admin', isActive: true });
    if (adminCount <= 1) {
      throw new AppError('Cannot deactivate the last active administrator.', 400);
    }
  }

  target.isActive = isActive;
  await target.save();

  res.status(200).json({
    success: true,
    message: isActive ? 'User account activated.' : 'User account deactivated.',
    user: target.toJSON(),
  });
});
