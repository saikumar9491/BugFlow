import path from 'path';
import fs from 'fs';
import Bug from '../models/Bug.js';
import User from '../models/User.js';
import ActivityLog from '../models/ActivityLog.js';
import {
  getAccessibleProjectIds,
  isProjectMember,
  isValidObjectId,
  requireProjectAccess,
} from '../middleware/projectAccess.js';
import {
  safeUnlink,
  UPLOAD_DIR,
  verifyImageMagicBytes,
} from '../middleware/upload.js';
import { generateBugId } from '../utils/generateBugId.js';
import { logActivity } from '../services/activityService.js';
import { notifyUsers } from '../services/notificationService.js';
import {
  getAllowedNextStatuses,
  validateTransition,
} from '../services/bugLifecycleService.js';
import { findSimilarBugs } from '../services/similarityService.js';
import { recommendPriority } from '../services/priorityRecommendationService.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const POPULATE_FIELDS = [
  { path: 'project', select: 'name status category owner members' },
  { path: 'reporter', select: 'name email role avatar' },
  { path: 'assignedTo', select: 'name email role avatar jobTitle' },
  { path: 'duplicateOf', select: 'bugId title status' },
];

export async function findBugWithAccess(bugIdOrObjectId, user) {
  let bug = null;
  if (isValidObjectId(bugIdOrObjectId)) {
    bug = await Bug.findById(bugIdOrObjectId).populate(POPULATE_FIELDS);
  } else {
    bug = await Bug.findOne({ bugId: bugIdOrObjectId.toUpperCase() }).populate(
      POPULATE_FIELDS
    );
  }

  if (!bug) {
    throw new AppError('Bug not found.', 404);
  }

  if (!isProjectMember(user, bug.project)) {
    throw new AppError('You do not have access to this bug.', 403);
  }

  return bug;
}

export const listBugs = asyncHandler(async (req, res) => {
  const {
    project,
    status,
    priority,
    severity,
    category,
    assignedTo,
    reporter,
    search = '',
    overdue,
    sort = '-createdAt',
    page = 1,
    limit = 20,
  } = req.query;

  const accessibleIds = await getAccessibleProjectIds(req.user);
  if (!accessibleIds.length && req.user.role !== 'admin') {
    return res.status(200).json({
      success: true,
      bugs: [],
      pagination: { page: 1, limit: 20, total: 0, totalPages: 1 },
    });
  }

  const filter = {};

  if (project) {
    if (!isValidObjectId(project)) {
      throw new AppError('Invalid project ID filter.', 400);
    }
    const allowed =
      req.user.role === 'admin' ||
      accessibleIds.some((id) => id.toString() === project);
    if (!allowed) {
      throw new AppError('You do not have access to that project.', 403);
    }
    filter.project = project;
  } else if (req.user.role !== 'admin') {
    filter.project = { $in: accessibleIds };
  }

  if (typeof status === 'string' && status.trim()) {
    const statuses = status.split(',').map((s) => s.trim()).filter(Boolean);
    filter.status = statuses.length > 1 ? { $in: statuses } : statuses[0];
  }
  if (typeof priority === 'string' && priority.trim()) filter.priority = priority.trim();
  if (typeof severity === 'string' && severity.trim()) filter.severity = severity.trim();
  if (typeof category === 'string' && category.trim()) filter.category = category.trim();
  if (typeof assignedTo === 'string' && isValidObjectId(assignedTo)) filter.assignedTo = assignedTo;
  if (typeof reporter === 'string' && isValidObjectId(reporter)) filter.reporter = reporter;

  if (overdue === 'true') {
    filter.dueDate = { $lt: new Date(), $ne: null };
    filter.status = { $nin: ['Resolved', 'Closed', 'Duplicate', 'Rejected'] };
  }

  if (typeof search === 'string' && search.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [
      { bugId: regex },
      { title: regex },
      { description: regex },
      { errorMessage: regex },
    ];
  }

  const allowedSorts = new Set([
    '-createdAt',
    'createdAt',
    '-updatedAt',
    'dueDate',
    '-dueDate',
    'priority',
    'status',
  ]);
  const sortKey = allowedSorts.has(sort) ? sort : '-createdAt';

  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (safePage - 1) * safeLimit;

  const [bugs, total] = await Promise.all([
    Bug.find(filter)
      .populate('project', 'name status category')
      .populate('reporter', 'name email role avatar')
      .populate('assignedTo', 'name email role avatar')
      .sort(sortKey)
      .skip(skip)
      .limit(safeLimit),
    Bug.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    bugs,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    },
  });
});

export const createBug = asyncHandler(async (req, res) => {
  const { project: projectId, assignedTo, ...rest } = req.body;

  const project = await requireProjectAccess(projectId, req.user);

  let finalAssignedTo = null;
  let assignedUser = null;
  let initialStatus = 'Open';

  if (assignedTo && req.user.role === 'admin') {
    if (!isValidObjectId(assignedTo)) {
      throw new AppError('Invalid assigned developer ID.', 400);
    }
    const dev = await User.findById(assignedTo);
    if (!dev || !dev.isActive) {
      throw new AppError('Assigned user not found or inactive.', 404);
    }
    if (!isProjectMember(dev, project)) {
      throw new AppError(
        'Assigned developer must be a member of this project.',
        400
      );
    }
    finalAssignedTo = dev._id;
    assignedUser = dev;
    initialStatus = 'Assigned';
  }

  const bugId = await generateBugId();

  const bug = await Bug.create({
    ...rest,
    bugId,
    project: project._id,
    reporter: req.user._id,
    assignedTo: finalAssignedTo,
    status: initialStatus,
  });

  await logActivity({
    bug: bug._id,
    project: project._id,
    user: req.user._id,
    action: 'bug_created',
    newValue: `${bug.bugId} (${bug.status})`,
  });

  if (assignedUser) {
    await logActivity({
      bug: bug._id,
      project: project._id,
      user: req.user._id,
      action: 'assigned',
      field: 'assignedTo',
      previousValue: 'Unassigned',
      newValue: assignedUser.name,
    });
  }

  await bug.populate(POPULATE_FIELDS);

  res.status(201).json({
    success: true,
    message: `Bug ${bug.bugId} reported successfully.`,
    bug,
  });
});

export const getBug = asyncHandler(async (req, res) => {
  const bug = await findBugWithAccess(req.params.id, req.user);
  res.status(200).json({
    success: true,
    bug,
    allowedTransitions: getAllowedNextStatuses(bug, req.user),
  });
});

export const updateBug = asyncHandler(async (req, res) => {
  const bug = await findBugWithAccess(req.params.id, req.user);

  const isAdmin = req.user.role === 'admin';
  const isReporter = bug.reporter._id.toString() === req.user._id.toString();
  const isAssignedDev =
    bug.assignedTo && bug.assignedTo._id.toString() === req.user._id.toString();

  const prevPriority = bug.priority;
  const prevSeverity = bug.severity;

  if (isAdmin) {
    const allowed = [
      'title',
      'description',
      'category',
      'severity',
      'priority',
      'stepsToReproduce',
      'expectedBehavior',
      'actualBehavior',
      'errorMessage',
      'codeSnippet',
      'browserOrOs',
      'environment',
      'dueDate',
      'resolutionDetails',
    ];
    for (const key of allowed) {
      if (req.body[key] !== undefined) bug[key] = req.body[key];
    }
  } else if (isReporter && ['Open', 'Reopened'].includes(bug.status)) {
    const allowed = [
      'title',
      'description',
      'category',
      'severity',
      'priority',
      'stepsToReproduce',
      'expectedBehavior',
      'actualBehavior',
      'errorMessage',
      'codeSnippet',
      'browserOrOs',
      'environment',
    ];
    for (const key of allowed) {
      if (req.body[key] !== undefined) bug[key] = req.body[key];
    }
  } else if (isAssignedDev) {
    if (req.body.resolutionDetails === undefined) {
      throw new AppError(
        'Developers can only update resolution details on assigned bugs.',
        403
      );
    }
    bug.resolutionDetails = req.body.resolutionDetails;
  } else {
    throw new AppError('You do not have permission to edit this bug.', 403);
  }

  await bug.save();

  if (bug.priority !== prevPriority) {
    await logActivity({
      bug: bug._id,
      project: bug.project._id,
      user: req.user._id,
      action: 'priority_changed',
      field: 'priority',
      previousValue: prevPriority,
      newValue: bug.priority,
    });
    await notifyUsers({
      recipientIds: [bug.reporter, bug.assignedTo],
      actorId: req.user._id,
      type: 'priority_change',
      title: `Priority changed on ${bug.bugId}`,
      message: `${req.user.name} changed priority from ${prevPriority} to ${bug.priority}.`,
      bug: bug._id,
      project: bug.project._id,
    });
  } else if (bug.severity !== prevSeverity) {
    await logActivity({
      bug: bug._id,
      project: bug.project._id,
      user: req.user._id,
      action: 'severity_changed',
      field: 'severity',
      previousValue: prevSeverity,
      newValue: bug.severity,
    });
  } else {
    await logActivity({
      bug: bug._id,
      project: bug.project._id,
      user: req.user._id,
      action: 'bug_updated',
      note: 'Updated bug details',
    });
  }

  await bug.populate(POPULATE_FIELDS);

  res.status(200).json({
    success: true,
    message: 'Bug updated successfully.',
    bug,
  });
});

export const assignBug = asyncHandler(async (req, res) => {
  const bug = await findBugWithAccess(req.params.id, req.user);
  const { assignedTo, note = '' } = req.body;

  const previousName = bug.assignedTo?.name || 'Unassigned';
  const prevStatus = bug.status;

  if (!assignedTo) {
    bug.assignedTo = null;
    if (bug.status === 'Assigned' || bug.status === 'In Progress') {
      bug.status = 'Open';
    }
    await bug.save();

    await logActivity({
      bug: bug._id,
      project: bug.project._id,
      user: req.user._id,
      action: 'assigned',
      field: 'assignedTo',
      previousValue: previousName,
      newValue: 'Unassigned',
      note,
    });
    if (bug.status !== prevStatus) {
      await logActivity({
        bug: bug._id,
        project: bug.project._id,
        user: req.user._id,
        action: 'status_changed',
        field: 'status',
        previousValue: prevStatus,
        newValue: bug.status,
        note: note || 'Unassigned developer',
      });
    }
  } else {
    if (!isValidObjectId(assignedTo)) {
      throw new AppError('Invalid developer ID.', 400);
    }
    const dev = await User.findById(assignedTo);
    if (!dev || !dev.isActive) {
      throw new AppError('Target user not found or inactive.', 404);
    }
    if (!isProjectMember(dev, bug.project)) {
      throw new AppError(
        'Assigned developer must be a member of this project.',
        400
      );
    }

    bug.assignedTo = dev._id;
    if (bug.status === 'Open' || bug.status === 'Reopened') {
      bug.status = 'Assigned';
    }
    await bug.save();

    await logActivity({
      bug: bug._id,
      project: bug.project._id,
      user: req.user._id,
      action: 'assigned',
      field: 'assignedTo',
      previousValue: previousName,
      newValue: dev.name,
      note,
    });

    if (bug.status !== prevStatus) {
      await logActivity({
        bug: bug._id,
        project: bug.project._id,
        user: req.user._id,
        action: 'status_changed',
        field: 'status',
        previousValue: prevStatus,
        newValue: bug.status,
        note: `Auto-moved after assigning to ${dev.name}`,
      });
    }

    await notifyUsers({
      recipientIds: [dev._id, bug.reporter],
      actorId: req.user._id,
      type: 'assignment',
      title: `Assigned ${bug.bugId}`,
      message: `${req.user.name} assigned "${bug.title}" to ${dev.name}.`,
      bug: bug._id,
      project: bug.project._id,
    });
  }

  await bug.populate(POPULATE_FIELDS);

  res.status(200).json({
    success: true,
    message: bug.assignedTo
      ? `Bug assigned to ${bug.assignedTo.name}.`
      : 'Bug unassigned.',
    bug,
    allowedTransitions: getAllowedNextStatuses(bug, req.user),
  });
});

export const transitionBugStatus = asyncHandler(async (req, res) => {
  const bug = await findBugWithAccess(req.params.id, req.user);
  const { status: targetStatus, note = '', resolutionDetails, assignedTo, duplicateOf } = req.body;

  const prevStatus = bug.status;
  const rule = validateTransition(bug, targetStatus, req.user, req.body);

  if (rule.requiresAssignee && !bug.assignedTo && assignedTo) {
    if (!isValidObjectId(assignedTo)) {
      throw new AppError('Invalid assigned developer ID.', 400);
    }
    const dev = await User.findById(assignedTo);
    if (!dev || !dev.isActive || !isProjectMember(dev, bug.project)) {
      throw new AppError(
        'Assigned developer must be an active member of this project.',
        400
      );
    }
    bug.assignedTo = dev._id;
    await logActivity({
      bug: bug._id,
      project: bug.project._id,
      user: req.user._id,
      action: 'assigned',
      field: 'assignedTo',
      previousValue: 'Unassigned',
      newValue: dev.name,
    });
  }

  if (rule.clearsAssignee) {
    bug.assignedTo = null;
  }
  if (rule.setsResolvedAt) {
    bug.resolvedAt = new Date();
  }
  if (rule.clearsResolvedAt) {
    bug.resolvedAt = null;
  }
  if (rule.setsClosedAt) {
    bug.closedAt = new Date();
  }
  if (rule.clearsClosedAt) {
    bug.closedAt = null;
  }
  if (rule.clearsDuplicate) {
    bug.duplicateOf = null;
  }

  if (targetStatus === 'Duplicate' && duplicateOf) {
    if (isValidObjectId(duplicateOf)) {
      bug.duplicateOf = duplicateOf;
    }
  }

  if (resolutionDetails !== undefined) {
    bug.resolutionDetails = resolutionDetails;
  }

  bug.status = targetStatus;
  await bug.save();

  await logActivity({
    bug: bug._id,
    project: bug.project._id,
    user: req.user._id,
    action: targetStatus === 'Duplicate' ? 'marked_duplicate' : 'status_changed',
    field: 'status',
    previousValue: prevStatus,
    newValue: targetStatus,
    note,
  });

  await notifyUsers({
    recipientIds: [bug.reporter, bug.assignedTo],
    actorId: req.user._id,
    type: 'status_change',
    title: `${bug.bugId} moved to ${targetStatus}`,
    message: `${req.user.name} changed status from ${prevStatus} to ${targetStatus}.`,
    bug: bug._id,
    project: bug.project._id,
  });

  await bug.populate(POPULATE_FIELDS);

  res.status(200).json({
    success: true,
    message: `Status updated to ${targetStatus}.`,
    bug,
    allowedTransitions: getAllowedNextStatuses(bug, req.user),
  });
});

export const getBugActivity = asyncHandler(async (req, res) => {
  const bug = await findBugWithAccess(req.params.id, req.user);

  const activities = await ActivityLog.find({ bug: bug._id })
    .populate('user', 'name email role avatar')
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    activities,
  });
});

export const deleteBug = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    throw new AppError('Invalid bug ID.', 400);
  }

  const bug = await Bug.findById(req.params.id);
  if (!bug) {
    throw new AppError('Bug not found.', 404);
  }

  for (const att of bug.attachments || []) {
    const filePath = path.resolve(UPLOAD_DIR, path.basename(att.filename));
    if (filePath.startsWith(UPLOAD_DIR)) {
      safeUnlink(filePath);
    }
  }

  await ActivityLog.deleteMany({ bug: bug._id });
  await bug.deleteOne();

  res.status(200).json({
    success: true,
    message: `Bug ${bug.bugId} deleted successfully.`,
  });
});

export const uploadBugAttachment = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError('Please attach an image file (field name: "screenshot").', 400);
  }

  const filePath = req.file.path;

  if (!verifyImageMagicBytes(filePath)) {
    safeUnlink(filePath);
    throw new AppError(
      'Uploaded file content is not a valid PNG, JPEG, WEBP, or GIF image.',
      400
    );
  }

  let bug;
  try {
    bug = await findBugWithAccess(req.params.id, req.user);
  } catch (err) {
    safeUnlink(filePath);
    throw err;
  }

  const isAdmin = req.user.role === 'admin';
  const isReporter = bug.reporter._id.toString() === req.user._id.toString();
  const isAssignedDev =
    bug.assignedTo && bug.assignedTo._id.toString() === req.user._id.toString();

  if (!isAdmin && !isReporter && !isAssignedDev) {
    safeUnlink(filePath);
    throw new AppError(
      'Only an Admin, the reporter, or the assigned developer can upload screenshots.',
      403
    );
  }

  const attachment = {
    filename: req.file.filename,
    originalName: path.basename(req.file.originalname || req.file.filename),
    mimeType: req.file.mimetype,
    size: req.file.size,
    uploadedBy: req.user._id,
    uploadedAt: new Date(),
  };

  bug.attachments.push(attachment);
  await bug.save();

  await logActivity({
    bug: bug._id,
    project: bug.project._id,
    user: req.user._id,
    action: 'attachment_added',
    newValue: attachment.originalName,
  });

  await bug.populate(POPULATE_FIELDS);

  res.status(201).json({
    success: true,
    message: 'Screenshot uploaded successfully.',
    attachment,
    bug,
  });
});

export const serveBugAttachment = asyncHandler(async (req, res) => {
  const bug = await findBugWithAccess(req.params.id, req.user);
  const safeName = path.basename(req.params.filename);

  const attachment = (bug.attachments || []).find(
    (a) => a.filename === safeName
  );
  if (!attachment) {
    throw new AppError('Attachment not found on this bug.', 404);
  }

  const filePath = path.resolve(UPLOAD_DIR, safeName);
  if (!filePath.startsWith(UPLOAD_DIR) || !fs.existsSync(filePath)) {
    throw new AppError('Attachment file is missing from storage.', 404);
  }

  res.setHeader('Content-Type', attachment.mimeType);
  res.setHeader(
    'Content-Disposition',
    `inline; filename="${attachment.originalName.replace(/"/g, '')}"`
  );
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.sendFile(filePath);
});

export const deleteBugAttachment = asyncHandler(async (req, res) => {
  const bug = await findBugWithAccess(req.params.id, req.user);
  const safeName = path.basename(req.params.filename);

  const attachment = (bug.attachments || []).find(
    (a) => a.filename === safeName
  );
  if (!attachment) {
    throw new AppError('Attachment not found on this bug.', 404);
  }

  const isAdmin = req.user.role === 'admin';
  const isUploader =
    attachment.uploadedBy &&
    attachment.uploadedBy.toString() === req.user._id.toString();

  if (!isAdmin && !isUploader) {
    throw new AppError(
      'Only an Admin or the user who uploaded this screenshot can delete it.',
      403
    );
  }

  bug.attachments = bug.attachments.filter((a) => a.filename !== safeName);
  await bug.save();

  await logActivity({
    bug: bug._id,
    project: bug.project._id,
    user: req.user._id,
    action: 'attachment_removed',
    previousValue: attachment.originalName,
  });

  const filePath = path.resolve(UPLOAD_DIR, safeName);
  if (filePath.startsWith(UPLOAD_DIR)) {
    safeUnlink(filePath);
  }

  res.status(200).json({
    success: true,
    message: 'Screenshot removed.',
  });
});

export const listMyAssignedBugs = asyncHandler(async (req, res) => {
  const bugs = await Bug.find({ assignedTo: req.user._id })
    .populate('project', 'name status category')
    .populate('reporter', 'name email role avatar')
    .populate('assignedTo', 'name email role avatar')
    .sort({ updatedAt: -1 });

  res.status(200).json({
    success: true,
    bugs,
  });
});

export const listMyReportedBugs = asyncHandler(async (req, res) => {
  const bugs = await Bug.find({ reporter: req.user._id })
    .populate('project', 'name status category')
    .populate('reporter', 'name email role avatar')
    .populate('assignedTo', 'name email role avatar')
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    bugs,
  });
});

export const checkDuplicateBugs = asyncHandler(async (req, res) => {
  const { project: projectId, title, description, excludeBugId } = req.body;
  await requireProjectAccess(projectId, req.user);

  const matches = await findSimilarBugs({
    projectId,
    title,
    description,
    excludeBugId: excludeBugId && isValidObjectId(excludeBugId) ? excludeBugId : null,
  });

  res.status(200).json({
    success: true,
    matches,
  });
});

export const recommendBugPriority = asyncHandler(async (req, res) => {
  const recommendation = recommendPriority(req.body);
  res.status(200).json({
    success: true,
    ...recommendation,
  });
});
