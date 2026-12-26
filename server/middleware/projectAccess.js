import mongoose from 'mongoose';
import Project from '../models/Project.js';
import { AppError } from '../utils/AppError.js';

export function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

export function isProjectMember(user, project) {
  if (!user || !project) return false;
  if (user.role === 'admin') return true;

  const userId = user._id.toString();
  if (project.owner && project.owner.toString() === userId) return true;

  return (project.members || []).some((m) => {
    const memberId = m.user?._id ? m.user._id.toString() : m.user?.toString();
    return memberId === userId;
  });
}

export async function getAccessibleProjectIds(user) {
  if (user.role === 'admin') {
    const all = await Project.find({}).select('_id').lean();
    return all.map((p) => p._id);
  }
  const projects = await Project.find({
    $or: [{ owner: user._id }, { 'members.user': user._id }],
  })
    .select('_id')
    .lean();
  return projects.map((p) => p._id);
}

export async function requireProjectAccess(projectId, user, options = {}) {
  if (!isValidObjectId(projectId)) {
    throw new AppError('Invalid project ID.', 400);
  }

  let query = Project.findById(projectId);
  if (options.populateMembers) {
    query = query
      .populate('owner', 'name email role avatar jobTitle')
      .populate('members.user', 'name email role avatar jobTitle isActive');
  }

  const project = await query;
  if (!project) {
    throw new AppError('Project not found.', 404);
  }

  if (!isProjectMember(user, project)) {
    throw new AppError('You do not have access to this project.', 403);
  }

  return project;
}
