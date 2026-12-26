import { AppError } from '../utils/AppError.js';

/**
 * Authoritative bug status transition state machine.
 * Key = current status, Value = map of target status -> rule.
 * roleKeys: 'admin' | 'assigned_dev' | 'tester_member'
 */
export const TRANSITION_RULES = {
  Open: {
    Assigned: { roles: ['admin'], requiresAssignee: true },
    Duplicate: { roles: ['admin'] },
    Rejected: { roles: ['admin'], requiresNote: true },
  },
  Assigned: {
    'In Progress': { roles: ['admin', 'assigned_dev'] },
    Open: { roles: ['admin'], clearsAssignee: true },
    Duplicate: { roles: ['admin'] },
    Rejected: { roles: ['admin'], requiresNote: true },
  },
  'In Progress': {
    'Under Testing': { roles: ['admin', 'assigned_dev'], requireResolutionForDev: true },
    Assigned: { roles: ['admin', 'assigned_dev'] },
    Open: { roles: ['admin'], clearsAssignee: true },
    Duplicate: { roles: ['admin'] },
    Rejected: { roles: ['admin'], requiresNote: true },
  },
  'Under Testing': {
    Resolved: { roles: ['admin', 'tester_member'], setsResolvedAt: true },
    Reopened: { roles: ['admin', 'tester_member'], requiresNote: true },
  },
  Resolved: {
    Closed: { roles: ['admin', 'tester_member'], setsClosedAt: true },
    Reopened: { roles: ['admin', 'tester_member'], requiresNote: true, clearsResolvedAt: true },
  },
  Reopened: {
    Assigned: { roles: ['admin'], requiresAssignee: true },
    'In Progress': { roles: ['admin', 'assigned_dev'], requiresExistingAssignee: true },
    Duplicate: { roles: ['admin'] },
    Rejected: { roles: ['admin'], requiresNote: true },
  },
  Duplicate: {
    Open: { roles: ['admin'], clearsDuplicate: true },
  },
  Rejected: {
    Open: { roles: ['admin'] },
  },
  Closed: {
    Reopened: {
      roles: ['admin', 'tester_member'],
      requiresNote: true,
      clearsResolvedAt: true,
      clearsClosedAt: true,
    },
  },
};

export function getActorKeys(bug, user) {
  const keys = new Set();
  if (user.role === 'admin') keys.add('admin');

  const userId = user._id.toString();
  const assignedId = bug.assignedTo?._id
    ? bug.assignedTo._id.toString()
    : bug.assignedTo?.toString();
  if (assignedId && assignedId === userId) {
    keys.add('assigned_dev');
  }

  if (user.role === 'tester') {
    keys.add('tester_member');
  }

  return keys;
}

export function validateTransition(bug, targetStatus, user, payload = {}) {
  const currentStatus = bug.status;
  if (currentStatus === targetStatus) {
    throw new AppError(`Bug is already in "${targetStatus}" status.`, 400);
  }

  const fromRules = TRANSITION_RULES[currentStatus];
  if (!fromRules || !fromRules[targetStatus]) {
    throw new AppError(
      `Invalid status transition from "${currentStatus}" to "${targetStatus}".`,
      400
    );
  }

  const rule = fromRules[targetStatus];
  const actorKeys = getActorKeys(bug, user);
  const authorized = rule.roles.some((r) => actorKeys.has(r));

  if (!authorized) {
    throw new AppError(
      `Your role is not permitted to move a bug from "${currentStatus}" to "${targetStatus}".`,
      403
    );
  }

  if (rule.requiresAssignee && !bug.assignedTo && !payload.assignedTo) {
    throw new AppError(
      'Assigning a developer is required before moving to "Assigned".',
      400
    );
  }

  if (rule.requiresExistingAssignee && !bug.assignedTo) {
    throw new AppError(
      'Cannot move to "In Progress" without an assigned developer.',
      400
    );
  }

  if (rule.requiresNote && (!payload.note || !payload.note.trim())) {
    throw new AppError(
      `A brief note/reason is required when moving to "${targetStatus}".`,
      400
    );
  }

  if (
    rule.requireResolutionForDev &&
    user.role === 'developer' &&
    !payload.resolutionDetails?.trim() &&
    !bug.resolutionDetails?.trim()
  ) {
    throw new AppError(
      'Please provide resolution details before moving to "Under Testing".',
      400
    );
  }

  return rule;
}

export function getAllowedNextStatuses(bug, user) {
  const fromRules = TRANSITION_RULES[bug.status];
  if (!fromRules) return [];
  const actorKeys = getActorKeys(bug, user);
  return Object.entries(fromRules)
    .filter(([, rule]) => rule.roles.some((r) => actorKeys.has(r)))
    .map(([status]) => status);
}
