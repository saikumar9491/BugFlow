import Notification from '../models/Notification.js';

export async function notifyUsers({
  recipientIds = [],
  actorId = null,
  type,
  title = '',
  message,
  bug = null,
  project = null,
}) {
  const actorStr = actorId ? actorId.toString() : null;
  const uniqueIds = [
    ...new Set(
      recipientIds
        .filter(Boolean)
        .map((id) => (id._id ? id._id.toString() : id.toString()))
        .filter((id) => id !== actorStr)
    ),
  ];

  if (!uniqueIds.length) return [];

  const docs = uniqueIds.map((userId) => ({
    user: userId,
    type,
    title,
    message,
    bug,
    project,
    isRead: false,
  }));

  return Notification.insertMany(docs);
}
