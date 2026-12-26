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

async function makeUser(name, email, role) {
  const passwordHash = await bcrypt.hash('Pass1234', 10);
  const user = await User.create({ name, email, passwordHash, role, isActive: true });
  const res = await request(app).post('/api/auth/login').send({ email, password: 'Pass1234' });
  return { user, token: res.body.token };
}

describe('Phase 5 — Analytics Aggregation & Scoping', () => {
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

  it('calculates exact KPIs, resolution rate, avg time, overdue count, and scopes by project membership', async () => {
    const admin = await makeUser('Admin', 'admin@p5.test', 'admin');
    const dev = await makeUser('Dev One', 'dev@p5.test', 'developer');
    const outsider = await makeUser('Outsider', 'out@p5.test', 'tester');

    const p1 = await Project.create({
      name: 'Alpha',
      description: 'First project',
      owner: admin.user._id,
      members: [
        { user: admin.user._id, projectRole: 'manager' },
        { user: dev.user._id, projectRole: 'developer' },
      ],
    });

    const p2 = await Project.create({
      name: 'Beta',
      description: 'Second project',
      owner: admin.user._id,
      members: [{ user: admin.user._id, projectRole: 'manager' }],
    });

    const createdAt = new Date(Date.now() - 4 * 60 * 60 * 1000); // 4h ago
    const resolvedAt = new Date(); // now -> ~4h resolution time
    const pastDue = new Date(Date.now() - 24 * 60 * 60 * 1000);

    await Bug.create([
      {
        bugId: 'BUG-001',
        title: 'Resolved bug',
        description: 'Fixed cleanly',
        project: p1._id,
        reporter: admin.user._id,
        assignedTo: dev.user._id,
        priority: 'High',
        status: 'Resolved',
        category: 'Backend Bug',
        createdAt,
        resolvedAt,
      },
      {
        bugId: 'BUG-002',
        title: 'Overdue critical bug',
        description: 'Needs immediate attention',
        project: p1._id,
        reporter: admin.user._id,
        assignedTo: dev.user._id,
        priority: 'Critical',
        status: 'Open',
        category: 'Security Bug',
        dueDate: pastDue,
      },
      {
        bugId: 'BUG-003',
        title: 'Other project bug',
        description: 'Only admin sees this',
        project: p2._id,
        reporter: admin.user._id,
        priority: 'Low',
        status: 'In Progress',
        category: 'UI/UX Bug',
      },
    ]);

    // Admin sees all 3 bugs across 2 projects
    const adminOverview = await request(app)
      .get('/api/analytics/overview')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(adminOverview.status).toBe(200);
    expect(adminOverview.body.overview.totalProjects).toBe(2);
    expect(adminOverview.body.overview.totalBugs).toBe(3);
    expect(adminOverview.body.overview.resolvedBugs).toBe(1);
    expect(adminOverview.body.overview.openBugs).toBe(1);
    expect(adminOverview.body.overview.inProgressBugs).toBe(1);
    expect(adminOverview.body.overview.criticalBugs).toBe(1);
    expect(adminOverview.body.overview.overdueBugs).toBe(1);
    expect(adminOverview.body.overview.resolutionRate).toBe(33.3);
    expect(adminOverview.body.overview.avgResolutionTimeHours).toBeGreaterThanOrEqual(3.9);
    expect(adminOverview.body.overview.formulas).toHaveProperty('resolutionRate');

    // Dev sees only Alpha (2 bugs, 1 resolved -> 50%)
    const devOverview = await request(app)
      .get('/api/analytics/overview')
      .set('Authorization', `Bearer ${dev.token}`);
    expect(devOverview.status).toBe(200);
    expect(devOverview.body.overview.totalProjects).toBe(1);
    expect(devOverview.body.overview.totalBugs).toBe(2);
    expect(devOverview.body.overview.resolutionRate).toBe(50);

    // Charts return real developer workload
    const chartsRes = await request(app)
      .get('/api/analytics/charts')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(chartsRes.status).toBe(200);
    expect(chartsRes.body.charts.developerWorkload).toHaveLength(1);
    expect(chartsRes.body.charts.developerWorkload[0].name).toBe('Dev One');
    expect(chartsRes.body.charts.developerWorkload[0].active).toBe(1);
    expect(chartsRes.body.charts.developerWorkload[0].completed).toBe(1);

    // Outsider cannot request Alpha's analytics directly
    const forbidden = await request(app)
      .get(`/api/analytics/overview?project=${p1._id}`)
      .set('Authorization', `Bearer ${outsider.token}`);
    expect(forbidden.status).toBe(403);
  });
});
