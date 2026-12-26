import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import app from '../app.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import User from '../models/User.js';
import Project from '../models/Project.js';
import Bug from '../models/Bug.js';
import Counter from '../models/Counter.js';
import ActivityLog from '../models/ActivityLog.js';

async function makeUser(name, email, role) {
  const passwordHash = await bcrypt.hash('Pass1234', 10);
  const user = await User.create({ name, email, passwordHash, role, isActive: true });
  const res = await request(app).post('/api/auth/login').send({ email, password: 'Pass1234' });
  return { user, token: res.body.token };
}

describe('Phase 4 — Assignment, Bug Lifecycle & Activity Logs', () => {
  beforeAll(async () => {
    await connectDB(env.MONGODB_TEST_URI);
  });

  beforeEach(async () => {
    await Promise.all([
      User.deleteMany({}),
      Project.deleteMany({}),
      Bug.deleteMany({}),
      Counter.deleteMany({}),
      ActivityLog.deleteMany({}),
    ]);
  });

  afterAll(async () => {
    await Promise.all([
      User.deleteMany({}),
      Project.deleteMany({}),
      Bug.deleteMany({}),
      Counter.deleteMany({}),
      ActivityLog.deleteMany({}),
    ]);
    await disconnectDB();
  });

  it('enforces full lifecycle transitions, roles, and writes complete activity logs', async () => {
    const admin = await makeUser('Admin', 'admin@p4.test', 'admin');
    const dev = await makeUser('Dev', 'dev@p4.test', 'developer');
    const tester = await makeUser('Tester', 'tester@p4.test', 'tester');
    const outsider = await makeUser('Outsider', 'out@p4.test', 'developer');

    const projRes = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        name: 'Core Platform',
        description: 'Main application',
        memberIds: [dev.user._id.toString(), tester.user._id.toString()],
      });
    const projectId = projRes.body.project._id;

    const bugRes = await request(app)
      .post('/api/bugs')
      .set('Authorization', `Bearer ${tester.token}`)
      .send({
        title: 'Dashboard crash on empty state',
        description: 'Reading property map of undefined when zero projects exist.',
        project: projectId,
        category: 'Frontend Bug',
        priority: 'High',
      });
    const bugId = bugRes.body.bug._id;
    expect(bugRes.body.bug.status).toBe('Open');

    // Invalid jump Open -> Resolved should return 400
    const badJump = await request(app)
      .patch(`/api/bugs/${bugId}/status`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ status: 'Resolved' });
    expect(badJump.status).toBe(400);

    // Non-member cannot be assigned
    const badAssign = await request(app)
      .patch(`/api/bugs/${bugId}/assign`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ assignedTo: outsider.user._id.toString() });
    expect(badAssign.status).toBe(400);

    // Admin assigns project dev -> auto-moves Open -> Assigned
    const assignRes = await request(app)
      .patch(`/api/bugs/${bugId}/assign`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ assignedTo: dev.user._id.toString() });
    expect(assignRes.status).toBe(200);
    expect(assignRes.body.bug.status).toBe('Assigned');

    // Tester cannot move Assigned -> In Progress (403)
    const testerForbidden = await request(app)
      .patch(`/api/bugs/${bugId}/status`)
      .set('Authorization', `Bearer ${tester.token}`)
      .send({ status: 'In Progress' });
    expect(testerForbidden.status).toBe(403);

    // Dev moves Assigned -> In Progress
    const inProg = await request(app)
      .patch(`/api/bugs/${bugId}/status`)
      .set('Authorization', `Bearer ${dev.token}`)
      .send({ status: 'In Progress' });
    expect(inProg.status).toBe(200);
    expect(inProg.body.bug.status).toBe('In Progress');

    // Dev must provide resolutionDetails when moving to Under Testing
    const missingRes = await request(app)
      .patch(`/api/bugs/${bugId}/status`)
      .set('Authorization', `Bearer ${dev.token}`)
      .send({ status: 'Under Testing' });
    expect(missingRes.status).toBe(400);

    const testing = await request(app)
      .patch(`/api/bugs/${bugId}/status`)
      .set('Authorization', `Bearer ${dev.token}`)
      .send({
        status: 'Under Testing',
        resolutionDetails: 'Initialized state with empty array and added guard.',
      });
    expect(testing.status).toBe(200);
    expect(testing.body.bug.status).toBe('Under Testing');

    // Dev cannot self-resolve Under Testing -> Resolved (403)
    const devResolve = await request(app)
      .patch(`/api/bugs/${bugId}/status`)
      .set('Authorization', `Bearer ${dev.token}`)
      .send({ status: 'Resolved' });
    expect(devResolve.status).toBe(403);

    // Tester reopens without note -> 400
    const reopenNoNote = await request(app)
      .patch(`/api/bugs/${bugId}/status`)
      .set('Authorization', `Bearer ${tester.token}`)
      .send({ status: 'Reopened' });
    expect(reopenNoNote.status).toBe(400);

    // Tester approves Resolved -> sets resolvedAt
    const resolved = await request(app)
      .patch(`/api/bugs/${bugId}/status`)
      .set('Authorization', `Bearer ${tester.token}`)
      .send({ status: 'Resolved', note: 'Verified on staging.' });
    expect(resolved.status).toBe(200);
    expect(resolved.body.bug.resolvedAt).toBeTruthy();

    // Tester closes bug -> sets closedAt
    const closed = await request(app)
      .patch(`/api/bugs/${bugId}/status`)
      .set('Authorization', `Bearer ${tester.token}`)
      .send({ status: 'Closed' });
    expect(closed.status).toBe(200);
    expect(closed.body.bug.closedAt).toBeTruthy();

    // Tester reopens closed bug -> clears resolvedAt & closedAt
    const reopened = await request(app)
      .patch(`/api/bugs/${bugId}/status`)
      .set('Authorization', `Bearer ${tester.token}`)
      .send({ status: 'Reopened', note: 'Regression found on Safari.' });
    expect(reopened.status).toBe(200);
    expect(reopened.body.bug.resolvedAt).toBeNull();
    expect(reopened.body.bug.closedAt).toBeNull();

    // Check activity log trail
    const activityRes = await request(app)
      .get(`/api/bugs/${bugId}/activity`)
      .set('Authorization', `Bearer ${admin.token}`);
    expect(activityRes.status).toBe(200);
    expect(activityRes.body.activities.length).toBeGreaterThanOrEqual(7);
    expect(activityRes.body.activities[0].newValue).toBe('Reopened');
  });

  it('supports admin Duplicate and Rejected transitions and blocks non-admins', async () => {
    const admin = await makeUser('Admin', 'admin@p4.test', 'admin');
    const tester = await makeUser('Tester', 'tester@p4.test', 'tester');

    const projRes = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        name: 'API Gateway',
        description: 'Gateway service',
        memberIds: [tester.user._id.toString()],
      });

    const bugRes = await request(app)
      .post('/api/bugs')
      .set('Authorization', `Bearer ${tester.token}`)
      .send({
        title: 'Rate limit header typo',
        description: 'Header name is misspelled in 429 response body.',
        project: projRes.body.project._id,
      });
    const bugId = bugRes.body.bug._id;

    const testerReject = await request(app)
      .patch(`/api/bugs/${bugId}/status`)
      .set('Authorization', `Bearer ${tester.token}`)
      .send({ status: 'Rejected', note: 'Not needed' });
    expect(testerReject.status).toBe(403);

    const adminReject = await request(app)
      .patch(`/api/bugs/${bugId}/status`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ status: 'Rejected', note: 'Intended behavior per API v2 spec.' });
    expect(adminReject.status).toBe(200);
    expect(adminReject.body.bug.status).toBe('Rejected');

    const backToOpen = await request(app)
      .patch(`/api/bugs/${bugId}/status`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ status: 'Open' });
    expect(backToOpen.status).toBe(200);
    expect(backToOpen.body.bug.status).toBe('Open');
  });
});
