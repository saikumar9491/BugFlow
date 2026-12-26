import ActivityLog from '../models/ActivityLog.js';

export async function logActivity({
  bug,
  project,
  user,
  action,
  field = '',
  previousValue = null,
  newValue = null,
  note = '',
}) {
  return ActivityLog.create({
    bug,
    project,
    user,
    action,
    field,
    previousValue,
    newValue,
    note,
  });
}
