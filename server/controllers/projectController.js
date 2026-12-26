import Project from '../models/Project.js';
import Bug from '../models/Bug.js';
import User from '../models/User.js';
import {
  isValidObjectId,
  requireProjectAccess,
} from '../middleware/projectAccess.js';
import { notifyUsers } from '../services/notificationService.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

async function attachBugStats(projects) {
  if (!projects.length) return [];
  const projectIds = projects.map((p) => p._id);

  const stats = await Bug.aggregate([
    { $match: { project: { $in: projectIds } } },
    {
      $group: {
        _id: '$project',
        totalBugs: { $sum: 1 },
        resolvedBugs: {
          $sum: {
            $cond: [{ $in: ['$status', ['Resolved', 'Closed']] }, 1, 0],
          },
        },
        openBugs: {
          $sum: {
            $cond: [{ $in: ['$status', ['Open', 'Reopened']] }, 1, 0],
          },
        },
        criticalBugs: {
          $sum: {
            $cond: [{ $eq: ['$priority', 'Critical'] }, 1, 0],
          },
        },
      },
    },
  ]);

  const statsMap = new Map(stats.map((s) => [s._id.toString(), s]));

  return projects.map((proj) => {
    const obj = proj.toJSON ? proj.toJSON() : { ...proj };
    const s = statsMap.get(obj._id.toString()) || {
      totalBugs: 0,
      resolvedBugs: 0,
      openBugs: 0,
      criticalBugs: 0,
    };
    const progress =
      s.totalBugs > 0 ? Math.round((s.resolvedBugs / s.totalBugs) * 100) : 0;
    return {
      ...obj,
      totalBugs: s.totalBugs,
      resolvedBugs: s.resolvedBugs,
      openBugs: s.openBugs,
      criticalBugs: s.criticalBugs,
      progress,
    };
  });
}

export const listProjects = asyncHandler(async (req, res) => {
  const { search = '', status, category } = req.query;

  const filter = {};
  if (req.user.role !== 'admin') {
    filter.$or = [{ owner: req.user._id }, { 'members.user': req.user._id }];
  }
  if (typeof status === 'string' && status.trim()) filter.status = status.trim();
  if (typeof category === 'string' && category.trim()) filter.category = category.trim();
  if (typeof search === 'string' && search.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    const searchClause = [{ name: regex }, { description: regex }];
    if (filter.$or) {
      filter.$and = [{ $or: filter.$or }, { $or: searchClause }];
      delete filter.$or;
    } else {
      filter.$or = searchClause;
    }
  }

  const projects = await Project.find(filter)
    .populate('owner', 'name email role avatar')
    .populate('members.user', 'name email role avatar jobTitle')
    .sort({ createdAt: -1 });

  const enriched = await attachBugStats(projects);

  res.status(200).json({
    success: true,
    projects: enriched,
  });
});

export const createProject = asyncHandler(async (req, res) => {
  const {
    name,
    description,
    category,
    status,
    repositoryUrl,
    startDate,
    dueDate,
    memberIds = [],
  } = req.body;

  const members = [
    {
      user: req.user._id,
      projectRole: 'manager',
      joinedAt: new Date(),
    },
  ];

  const uniqueMemberIds = [...new Set(memberIds)].filter(
    (id) => isValidObjectId(id) && id !== req.user._id.toString()
  );

  if (uniqueMemberIds.length) {
    const validUsers = await User.find({
      _id: { $in: uniqueMemberIds },
      isActive: true,
    }).select('_id role');

    for (const u of validUsers) {
      members.push({
        user: u._id,
        projectRole: u.role === 'admin' ? 'manager' : u.role,
        joinedAt: new Date(),
      });
    }
  }

  const project = await Project.create({
    name,
    description,
    category,
    status,
    repositoryUrl: repositoryUrl || '',
    startDate: startDate || new Date(),
    dueDate: dueDate || null,
    owner: req.user._id,
    members,
  });

  await project.populate([
    { path: 'owner', select: 'name email role avatar' },
    { path: 'members.user', select: 'name email role avatar jobTitle' },
  ]);

  const [enriched] = await attachBugStats([project]);

  res.status(201).json({
    success: true,
    message: 'Project created successfully.',
    project: enriched,
  });
});

export const getProject = asyncHandler(async (req, res) => {
  const project = await requireProjectAccess(req.params.id, req.user, {
    populateMembers: true,
  });
  const [enriched] = await attachBugStats([project]);

  res.status(200).json({
    success: true,
    project: enriched,
  });
});

export const updateProject = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    throw new AppError('Invalid project ID.', 400);
  }

  const updates = {};
  const allowed = [
    'name',
    'description',
    'category',
    'status',
    'repositoryUrl',
    'startDate',
    'dueDate',
  ];
  for (const key of allowed) {
    if (req.body[key] !== undefined) updates[key] = req.body[key];
  }

  const project = await Project.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  })
    .populate('owner', 'name email role avatar')
    .populate('members.user', 'name email role avatar jobTitle');

  if (!project) {
    throw new AppError('Project not found.', 404);
  }

  const [enriched] = await attachBugStats([project]);

  res.status(200).json({
    success: true,
    message: 'Project updated successfully.',
    project: enriched,
  });
});

export const deleteProject = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    throw new AppError('Invalid project ID.', 400);
  }

  const project = await Project.findById(req.params.id);
  if (!project) {
    throw new AppError('Project not found.', 404);
  }

  const bugCount = await Bug.countDocuments({ project: project._id });
  if (bugCount > 0) {
    throw new AppError(
      `Cannot delete project with ${bugCount} existing bug(s). Archive the project or remove bugs first.`,
      400
    );
  }

  await project.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Project deleted successfully.',
  });
});

export const addProjectMember = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    throw new AppError('Invalid project ID.', 400);
  }

  const project = await Project.findById(req.params.id);
  if (!project) {
    throw new AppError('Project not found.', 404);
  }

  let targetUser = null;
  if (req.body.userId) {
    if (!isValidObjectId(req.body.userId)) {
      throw new AppError('Invalid user ID.', 400);
    }
    targetUser = await User.findById(req.body.userId);
  } else if (req.body.email) {
    targetUser = await User.findOne({ email: req.body.email.toLowerCase() });
  }

  if (!targetUser || !targetUser.isActive) {
    throw new AppError('Active user not found.', 404);
  }

  const alreadyMember = project.members.some(
    (m) => m.user.toString() === targetUser._id.toString()
  );
  if (alreadyMember) {
    throw new AppError('User is already a member of this project.', 409);
  }

  const projectRole =
    req.body.projectRole ||
    (targetUser.role === 'admin' ? 'manager' : targetUser.role);

  project.members.push({
    user: targetUser._id,
    projectRole,
    joinedAt: new Date(),
  });
  await project.save();

  await notifyUsers({
    recipientIds: [targetUser._id],
    actorId: req.user._id,
    type: 'project_invite',
    title: `Added to ${project.name}`,
    message: `${req.user.name} added you to project "${project.name}" as ${projectRole}.`,
    project: project._id,
  });

  await project.populate([
    { path: 'owner', select: 'name email role avatar' },
    { path: 'members.user', select: 'name email role avatar jobTitle' },
  ]);

  const [enriched] = await attachBugStats([project]);

  res.status(200).json({
    success: true,
    message: `${targetUser.name} added to project.`,
    project: enriched,
  });
});

export const removeProjectMember = asyncHandler(async (req, res) => {
  const { id, userId } = req.params;
  if (!isValidObjectId(id) || !isValidObjectId(userId)) {
    throw new AppError('Invalid project or user ID.', 400);
  }

  const project = await Project.findById(id);
  if (!project) {
    throw new AppError('Project not found.', 404);
  }

  if (project.owner.toString() === userId) {
    throw new AppError('Cannot remove the project owner.', 400);
  }

  const before = project.members.length;
  project.members = project.members.filter((m) => m.user.toString() !== userId);
  if (project.members.length === before) {
    throw new AppError('User is not a member of this project.', 404);
  }

  await project.save();
  await project.populate([
    { path: 'owner', select: 'name email role avatar' },
    { path: 'members.user', select: 'name email role avatar jobTitle' },
  ]);

  const [enriched] = await attachBugStats([project]);

  res.status(200).json({
    success: true,
    message: 'Member removed from project.',
    project: enriched,
  });
});
