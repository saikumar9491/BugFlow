import Monitor from '../models/Monitor.js';
import MonitorLog from '../models/MonitorLog.js';
import Bug from '../models/Bug.js';
import {
  getAccessibleProjectIds,
  isProjectMember,
  isValidObjectId,
  requireProjectAccess,
} from '../middleware/projectAccess.js';
import { assertSafeMonitorUrl } from '../utils/ssrfGuard.js';
import { generateBugId } from '../utils/generateBugId.js';
import { logActivity } from '../services/activityService.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listMonitors = asyncHandler(async (req, res) => {
  const accessibleIds = await getAccessibleProjectIds(req.user);
  const filter =
    req.user.role === 'admin' ? {} : { project: { $in: accessibleIds } };

  const monitors = await Monitor.find(filter)
    .populate('project', 'name status')
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    monitors,
  });
});

export const createMonitor = asyncHandler(async (req, res) => {
  const {
    project: projectId,
    name,
    url,
    method = 'GET',
    expectedStatus = 200,
    intervalSeconds = 300,
    autoBugThreshold = 3,
  } = req.body;

  if (!name?.trim() || !url?.trim() || !projectId) {
    throw new AppError('Project, endpoint name, and URL are required.', 400);
  }

  await requireProjectAccess(projectId, req.user);
  await assertSafeMonitorUrl(url.trim());

  const monitor = await Monitor.create({
    project: projectId,
    createdBy: req.user._id,
    name: name.trim(),
    url: url.trim(),
    method: method === 'HEAD' ? 'HEAD' : 'GET',
    expectedStatus: Number(expectedStatus) || 200,
    intervalSeconds: Math.max(30, Number(intervalSeconds) || 300),
    autoBugThreshold: Math.max(1, Number(autoBugThreshold) || 3),
  });

  await monitor.populate('project', 'name status');

  res.status(201).json({
    success: true,
    message: 'API monitor created.',
    monitor,
  });
});

export const runMonitorCheck = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    throw new AppError('Invalid monitor ID.', 400);
  }
  const monitor = await Monitor.findById(req.params.id).populate(
    'project',
    'name owner members'
  );
  if (!monitor) {
    throw new AppError('Monitor not found.', 404);
  }
  if (!isProjectMember(req.user, monitor.project)) {
    throw new AppError('You do not have access to this monitor.', 403);
  }

  // Re-validate against SSRF right before connecting (mitigates DNS rebinding)
  await assertSafeMonitorUrl(monitor.url);

  const startedAt = Date.now();
  let statusCode = null;
  let ok = false;
  let errorMsg = '';

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(monitor.url, {
      method: monitor.method,
      redirect: 'manual', // Block unsafe redirects to internal hosts
      signal: controller.signal,
    });
    statusCode = response.status;
    ok = statusCode === monitor.expectedStatus;
    if (!ok) {
      errorMsg =
        statusCode >= 300 && statusCode < 400
          ? `Unexpected redirect status ${statusCode} (redirects are not followed for security).`
          : `Expected HTTP ${monitor.expectedStatus}, received ${statusCode}.`;
    }
  } catch (err) {
    errorMsg = err.name === 'AbortError' ? 'Request timed out (8s).' : err.message;
  } finally {
    clearTimeout(timer);
  }

  const responseTimeMs = Date.now() - startedAt;

  monitor.lastCheckedAt = new Date();
  monitor.lastStatusCode = statusCode;
  monitor.lastResponseTimeMs = responseTimeMs;
  monitor.lastError = errorMsg;
  monitor.status = ok ? 'up' : 'down';
  monitor.consecutiveFailures = ok ? 0 : monitor.consecutiveFailures + 1;
  await monitor.save();

  const log = await MonitorLog.create({
    monitor: monitor._id,
    statusCode,
    responseTimeMs,
    ok,
    error: errorMsg,
  });

  let autoCreatedBug = null;
  if (!ok && monitor.consecutiveFailures === monitor.autoBugThreshold) {
    const bugId = await generateBugId();
    autoCreatedBug = await Bug.create({
      bugId,
      title: `API Monitor Down: ${monitor.name}`,
      description: `Automated alert: Endpoint ${monitor.url} failed ${monitor.consecutiveFailures} consecutive health check(s). Last error: ${errorMsg}`,
      project: monitor.project._id,
      reporter: req.user._id,
      category: 'API Bug',
      severity: 'Major',
      priority: 'High',
      status: 'Open',
      errorMessage: errorMsg,
    });
    await logActivity({
      bug: autoCreatedBug._id,
      project: monitor.project._id,
      user: req.user._id,
      action: 'bug_created',
      newValue: `${autoCreatedBug.bugId} (auto-monitor alert)`,
    });
  }

  res.status(200).json({
    success: true,
    monitor,
    log,
    autoCreatedBug,
  });
});

export const getMonitorLogs = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    throw new AppError('Invalid monitor ID.', 400);
  }
  const monitor = await Monitor.findById(req.params.id).populate(
    'project',
    'owner members'
  );
  if (!monitor) {
    throw new AppError('Monitor not found.', 404);
  }
  if (!isProjectMember(req.user, monitor.project)) {
    throw new AppError('You do not have access to this monitor.', 403);
  }

  const logs = await MonitorLog.find({ monitor: monitor._id })
    .sort({ createdAt: -1 })
    .limit(50);

  res.status(200).json({
    success: true,
    logs,
  });
});

export const deleteMonitor = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    throw new AppError('Invalid monitor ID.', 400);
  }
  const monitor = await Monitor.findById(req.params.id);
  if (!monitor) {
    throw new AppError('Monitor not found.', 404);
  }
  await MonitorLog.deleteMany({ monitor: monitor._id });
  await monitor.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Monitor deleted.',
  });
});
