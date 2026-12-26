import Comment from '../models/Comment.js';
import { findBugWithAccess } from './bugController.js';
import { isValidObjectId } from '../middleware/projectAccess.js';
import { logActivity } from '../services/activityService.js';
import { notifyUsers } from '../services/notificationService.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listComments = asyncHandler(async (req, res) => {
  const bug = await findBugWithAccess(req.params.id, req.user);

  const comments = await Comment.find({ bug: bug._id })
    .populate('user', 'name email role avatar')
    .sort({ createdAt: 1 });

  res.status(200).json({
    success: true,
    comments,
  });
});

export const createComment = asyncHandler(async (req, res) => {
  const bug = await findBugWithAccess(req.params.id, req.user);
  const { body, type } = req.body;

  // Enforce role-appropriate note types while keeping general 'comment' open to all members
  let effectiveType = type;
  if (req.user.role === 'developer' && type === 'tester_feedback') {
    effectiveType = 'comment';
  }
  if (req.user.role === 'tester' && type === 'technical_note') {
    effectiveType = 'comment';
  }

  const comment = await Comment.create({
    bug: bug._id,
    user: req.user._id,
    body,
    type: effectiveType,
  });

  await comment.populate('user', 'name email role avatar');

  await logActivity({
    bug: bug._id,
    project: bug.project._id,
    user: req.user._id,
    action: 'comment_added',
    newValue: effectiveType.replace('_', ' '),
    note: body.slice(0, 120),
  });

  await notifyUsers({
    recipientIds: [bug.reporter, bug.assignedTo],
    actorId: req.user._id,
    type: 'comment',
    title: `New comment on ${bug.bugId}`,
    message: `${req.user.name} commented on "${bug.title}".`,
    bug: bug._id,
    project: bug.project._id,
  });

  res.status(201).json({
    success: true,
    message: 'Comment added.',
    comment,
  });
});

export const updateComment = asyncHandler(async (req, res) => {
  const bug = await findBugWithAccess(req.params.id, req.user);
  const { commentId } = req.params;
  if (!isValidObjectId(commentId)) {
    throw new AppError('Invalid comment ID.', 400);
  }

  const comment = await Comment.findOne({ _id: commentId, bug: bug._id });
  if (!comment) {
    throw new AppError('Comment not found.', 404);
  }

  const isAuthor = comment.user.toString() === req.user._id.toString();
  if (!isAuthor && req.user.role !== 'admin') {
    throw new AppError('Only the author or an Admin can edit this comment.', 403);
  }

  comment.body = req.body.body;
  comment.editedAt = new Date();
  await comment.save();
  await comment.populate('user', 'name email role avatar');

  res.status(200).json({
    success: true,
    message: 'Comment updated.',
    comment,
  });
});

export const deleteComment = asyncHandler(async (req, res) => {
  const bug = await findBugWithAccess(req.params.id, req.user);
  const { commentId } = req.params;
  if (!isValidObjectId(commentId)) {
    throw new AppError('Invalid comment ID.', 400);
  }

  const comment = await Comment.findOne({ _id: commentId, bug: bug._id });
  if (!comment) {
    throw new AppError('Comment not found.', 404);
  }

  const isAuthor = comment.user.toString() === req.user._id.toString();
  if (!isAuthor && req.user.role !== 'admin') {
    throw new AppError('Only the author or an Admin can delete this comment.', 403);
  }

  await comment.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Comment deleted.',
  });
});
