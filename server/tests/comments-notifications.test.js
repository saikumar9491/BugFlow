import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import app from '../app.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import User from '../models/User.js';
import Project from '../models/Project.js';
import Bug from '../models/Bug.js';
import Comment from '../models/Comment.js';
import Notification from '../models/Notification.js';
import ActivityLog from '../models/ActivityLog.js';

async function makeUser(name, email, role) {
  const passwordHash = await bcrypt.hash('Pass1234', 10);
  const user = await User.create({ name, email, passwordHash, role, isActive: true });
  const res = await request(app).post('/api/auth/login').send({ email, password: 'Pass1234' });
  return { user, token: res.body.token };
}

describe('Phase 7 — Comments & Notifications', () => {
  beforeAll(async () => {
    await connectDB(env.MONGODB_TEST_URI);
  });

  beforeEach(async () => {
    await Promise.all([
      User.deleteMany({}),
      Project.deleteMany({}),
      Bug.deleteMany({}),
      Comment.deleteMany({}),
      Notification.deleteMany({}),
      ActivityLog.deleteMany({}),
    ]);
  });

  afterAll(async () => {
    await Promise.all([
      User.deleteMany({}),
      Project.deleteMany({}),
      Bug.deleteMany({}),
      Comment.deleteMany({}),
      Notification.deleteMany({}),
      ActivityLog.deleteMany({}),
    ]);
    await disconnectDB();
  });

  it('supports comment CRUD with authorship rules and sends notifications on events', async () => {
    const admin = await makeUser('Admin', 'admin@p7.test', 'admin');
    const dev = await makeUser('Dev', 'dev@p7.test', 'developer');
    const tester = await makeUser('Tester', 'tester@p7.test', 'tester');
    const outsider = await makeUser('Outsider', 'out@p7.test', 'tester');

    const projRes = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        name: 'Collab App',
        description: 'Testing collaboration',
        memberIds: [dev.user._id.toString(), tester.user._id.toString()],
      });
    const projectId = projRes.body.project._id;

    const bugRes = await request(app)
      .post('/api/bugs')
      .set('Authorization', `Bearer ${tester.token}`)
      .send({
        title: 'Save button freezes UI',
        description: 'Clicking save freezes the browser tab for 10 seconds.',
        project: projectId,
      });
    const bugId = bugRes.body.bug._id;

    // Admin assigns dev -> notifies dev & tester (not admin)
    await request(app)
      .patch(`/api/bugs/${bugId}/assign`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ assignedTo: dev.user._id.toString() });

    const devNotifRes = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${dev.token}`);
    expect(devNotifRes.status).toBe(200);
    expect(devNotifRes.body.unreadCount).toBeGreaterThanOrEqual(1);
    expect(devNotifRes.body.notifications[0].type).toBe('assignment');

    // Dev adds technical note -> notifies tester
    const commentRes = await request(app)
      .post(`/api/bugs/${bugId}/comments`)
      .set('Authorization', `Bearer ${dev.token}`)
      .send({ body: 'Found infinite re-render inside useEffect.', type: 'technical_note' });
    expect(commentRes.status).toBe(201);
    expect(commentRes.body.comment.type).toBe('technical_note');
    const commentId = commentRes.body.comment._id;

    // Outsider cannot read comments
    const outComments = await request(app)
      .get(`/api/bugs/${bugId}/comments`)
      .set('Authorization', `Bearer ${outsider.token}`);
    expect(outComments.status).toBe(403);

    // Tester cannot edit Dev's comment
    const testerEdit = await request(app)
      .patch(`/api/bugs/${bugId}/comments/${commentId}`)
      .set('Authorization', `Bearer ${tester.token}`)
      .send({ body: 'Hacked comment' });
    expect(testerEdit.status).toBe(403);

    // Dev edits own comment
    const devEdit = await request(app)
      .patch(`/api/bugs/${bugId}/comments/${commentId}`)
      .set('Authorization', `Bearer ${dev.token}`)
      .send({ body: 'Fixed dependency array inside useEffect.' });
    expect(devEdit.status).toBe(200);
    expect(devEdit.body.comment.editedAt).toBeTruthy();

    // Mark notification as read (isolation check: outsider cannot read dev's notif)
    const notifId = devNotifRes.body.notifications[0]._id;
    const outsiderRead = await request(app)
      .patch(`/api/notifications/${notifId}/read`)
      .set('Authorization', `Bearer ${outsider.token}`);
    expect(outsiderRead.status).toBe(404);

    const markAll = await request(app)
      .patch('/api/notifications/read-all')
      .set('Authorization', `Bearer ${dev.token}`);
    expect(markAll.status).toBe(200);

    const unreadAfter = await request(app)
      .get('/api/notifications/unread-count')
      .set('Authorization', `Bearer ${dev.token}`);
    expect(unreadAfter.body.unreadCount).toBe(0);

    // Admin deletes comment
    const delComment = await request(app)
      .delete(`/api/bugs/${bugId}/comments/${commentId}`)
      .set('Authorization', `Bearer ${admin.token}`);
    expect(delComment.status).toBe(200);
  });
});
