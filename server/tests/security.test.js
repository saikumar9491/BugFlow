import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import app from '../app.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import User from '../models/User.js';
import Project from '../models/Project.js';
import Bug from '../models/Bug.js';

async function makeUser(name, email, role) {
  const passwordHash = await bcrypt.hash('Pass1234', 10);
  const user = await User.create({ name, email, passwordHash, role, isActive: true });
  const res = await request(app).post('/api/auth/login').send({ email, password: 'Pass1234' });
  return { user, token: res.body.token };
}

describe('Phase 9 — Security Review Tests', () => {
  beforeAll(async () => {
    await connectDB(env.MONGODB_TEST_URI);
  });

  beforeEach(async () => {
    await Promise.all([User.deleteMany({}), Project.deleteMany({}), Bug.deleteMany({})]);
  });

  afterAll(async () => {
    await Promise.all([User.deleteMany({}), Project.deleteMany({}), Bug.deleteMany({})]);
    await disconnectDB();
  });

  it('ignores NoSQL operator objects passed in bug query parameters', async () => {
    const admin = await makeUser('Admin', 'admin@p9.test', 'admin');
    const proj = await Project.create({
      name: 'SecApp',
      description: 'Security test project',
      owner: admin.user._id,
      members: [{ user: admin.user._id, projectRole: 'manager' }],
    });

    await Bug.create({
      bugId: 'BUG-001',
      title: 'Normal bug',
      description: 'Testing query injection guard',
      project: proj._id,
      reporter: admin.user._id,
      priority: 'Low',
    });

    // If operator injection worked, ?priority[$ne]=Low would return 0 bugs cleanly or leak filtered records.
    // With string-type sanitization, operator object is ignored and list succeeds safely.
    const res = await request(app)
      .get('/api/bugs?priority[$ne]=Low')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(res.status).toBe(200);
    expect(res.body.bugs).toHaveLength(1);
  });

  it('blocks path traversal attempts on attachment download', async () => {
    const admin = await makeUser('Admin', 'admin@p9.test', 'admin');
    const proj = await Project.create({
      name: 'SecApp',
      description: 'Security test project',
      owner: admin.user._id,
      members: [{ user: admin.user._id, projectRole: 'manager' }],
    });
    const bug = await Bug.create({
      bugId: 'BUG-002',
      title: 'Traversal test bug',
      description: 'Testing path traversal defense',
      project: proj._id,
      reporter: admin.user._id,
    });

    const res = await request(app)
      .get(`/api/bugs/${bug._id}/attachments/..%2F..%2Fpackage.json`)
      .set('Authorization', `Bearer ${admin.token}`);
    expect(res.status).toBe(404);
  });

  it('handles invalid ObjectId parameters cleanly with 400 (never 500)', async () => {
    const admin = await makeUser('Admin', 'admin@p9.test', 'admin');
    const res = await request(app)
      .get('/api/projects/not-a-valid-id')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('includes security response headers from Helmet', async () => {
    const res = await request(app).get('/api/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('rejects unauthenticated requests to all protected resource groups', async () => {
    const endpoints = [
      '/api/auth/me',
      '/api/users',
      '/api/projects',
      '/api/bugs',
      '/api/analytics/overview',
      '/api/ai/history',
      '/api/notifications',
      '/api/monitors',
    ];

    for (const ep of endpoints) {
      const res = await request(app).get(ep);
      expect(res.status).toBe(401);
    }
  });
});
