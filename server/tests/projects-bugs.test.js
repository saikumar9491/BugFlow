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

// Minimal valid 1x1 PNG buffer
const VALID_PNG = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
  'hex'
);

async function makeUser(name, email, role) {
  const passwordHash = await bcrypt.hash('Pass1234', 10);
  const user = await User.create({ name, email, passwordHash, role, isActive: true });
  const res = await request(app).post('/api/auth/login').send({ email, password: 'Pass1234' });
  return { user, token: res.body.token };
}

describe('Phase 3 — Projects, Bugs & Protected Screenshot Uploads', () => {
  beforeAll(async () => {
    await connectDB(env.MONGODB_TEST_URI);
  });

  beforeEach(async () => {
    await Promise.all([
      User.deleteMany({}),
      Project.deleteMany({}),
      Bug.deleteMany({}),
      Counter.deleteMany({}),
    ]);
  });

  afterAll(async () => {
    await Promise.all([
      User.deleteMany({}),
      Project.deleteMany({}),
      Bug.deleteMany({}),
      Counter.deleteMany({}),
    ]);
    await disconnectDB();
  });

  it('allows only admin to create projects and scopes access by membership', async () => {
    const admin = await makeUser('Admin', 'admin@p3.test', 'admin');
    const dev = await makeUser('Dev', 'dev@p3.test', 'developer');
    const outsider = await makeUser('Outsider', 'out@p3.test', 'tester');

    const denied = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${dev.token}`)
      .send({ name: 'Blocked', description: 'Should fail' });
    expect(denied.status).toBe(403);

    const created = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        name: 'BugFlow Core',
        description: 'Main web application project',
        category: 'Web App',
        memberIds: [dev.user._id.toString()],
      });
    expect(created.status).toBe(201);
    expect(created.body.project.totalBugs).toBe(0);
    expect(created.body.project.progress).toBe(0);

    const projectId = created.body.project._id;

    // Member can view
    const devView = await request(app)
      .get(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${dev.token}`);
    expect(devView.status).toBe(200);

    // Non-member cannot view
    const outView = await request(app)
      .get(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${outsider.token}`);
    expect(outView.status).toBe(403);

    // Non-member list excludes project
    const outList = await request(app)
      .get('/api/projects')
      .set('Authorization', `Bearer ${outsider.token}`);
    expect(outList.body.projects).toHaveLength(0);
  });

  it('generates sequential BUG-001/BUG-002 IDs and ignores tester assignedTo', async () => {
    const admin = await makeUser('Admin', 'admin@p3.test', 'admin');
    const dev = await makeUser('Dev', 'dev@p3.test', 'developer');
    const tester = await makeUser('Tester', 'tester@p3.test', 'tester');

    const projRes = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        name: 'Payments API',
        description: 'Checkout and billing endpoints',
        memberIds: [dev.user._id.toString(), tester.user._id.toString()],
      });
    const projectId = projRes.body.project._id;

    const bug1 = await request(app)
      .post('/api/bugs')
      .set('Authorization', `Bearer ${tester.token}`)
      .send({
        title: 'Login button unresponsive',
        description: 'Clicking login does not trigger the submit handler on Chrome.',
        project: projectId,
        category: 'Authentication Bug',
        priority: 'High',
        assignedTo: dev.user._id.toString(), // Must be ignored for tester
      });

    expect(bug1.status).toBe(201);
    expect(bug1.body.bug.bugId).toBe('BUG-001');
    expect(bug1.body.bug.status).toBe('Open');
    expect(bug1.body.bug.assignedTo).toBeNull();

    const bug2 = await request(app)
      .post('/api/bugs')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        title: 'Webhook timeout on refund',
        description: 'Refund webhook times out when payload has more than 20 items.',
        project: projectId,
        category: 'Payment Bug',
        priority: 'Critical',
        assignedTo: dev.user._id.toString(),
      });

    expect(bug2.status).toBe(201);
    expect(bug2.body.bug.bugId).toBe('BUG-002');
    expect(bug2.body.bug.status).toBe('Assigned');
    expect(bug2.body.bug.assignedTo._id).toBe(dev.user._id.toString());

    // Live project stats update
    const refreshed = await request(app)
      .get(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${admin.token}`);
    expect(refreshed.body.project.totalBugs).toBe(2);
    expect(refreshed.body.project.criticalBugs).toBe(1);
  });

  it('validates screenshot magic bytes and serves files only to project members', async () => {
    const admin = await makeUser('Admin', 'admin@p3.test', 'admin');
    const tester = await makeUser('Tester', 'tester@p3.test', 'tester');
    const outsider = await makeUser('Outsider', 'out@p3.test', 'developer');

    const projRes = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        name: 'UI Portal',
        description: 'Customer portal interface',
        memberIds: [tester.user._id.toString()],
      });
    const projectId = projRes.body.project._id;

    const bugRes = await request(app)
      .post('/api/bugs')
      .set('Authorization', `Bearer ${tester.token}`)
      .send({
        title: 'Misaligned header logo',
        description: 'Logo shifts right on mobile viewport width below 400px.',
        project: projectId,
        category: 'UI/UX Bug',
      });
    const bugId = bugRes.body.bug._id;

    // Reject spoofed file claiming to be PNG
    const spoofed = await request(app)
      .post(`/api/bugs/${bugId}/attachments`)
      .set('Authorization', `Bearer ${tester.token}`)
      .attach('screenshot', Buffer.from('not really a png'), {
        filename: 'fake.png',
        contentType: 'image/png',
      });
    expect(spoofed.status).toBe(400);

    // Accept valid PNG
    const uploaded = await request(app)
      .post(`/api/bugs/${bugId}/attachments`)
      .set('Authorization', `Bearer ${tester.token}`)
      .attach('screenshot', VALID_PNG, {
        filename: 'repro.png',
        contentType: 'image/png',
      });
    expect(uploaded.status).toBe(201);
    const storedName = uploaded.body.attachment.filename;

    // Project member can download
    const allowedGet = await request(app)
      .get(`/api/bugs/${bugId}/attachments/${storedName}`)
      .set('Authorization', `Bearer ${tester.token}`);
    expect(allowedGet.status).toBe(200);
    expect(allowedGet.headers['content-type']).toMatch(/image\/png/);

    // Non-member gets 403
    const deniedGet = await request(app)
      .get(`/api/bugs/${bugId}/attachments/${storedName}`)
      .set('Authorization', `Bearer ${outsider.token}`);
    expect(deniedGet.status).toBe(403);

    // Delete bug cleans up cleanly
    const del = await request(app)
      .delete(`/api/bugs/${bugId}`)
      .set('Authorization', `Bearer ${admin.token}`);
    expect(del.status).toBe(200);
  });
});
