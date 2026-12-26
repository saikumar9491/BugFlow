import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import app from '../app.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import User from '../models/User.js';
import Project from '../models/Project.js';
import Monitor from '../models/Monitor.js';
import { assertSafeMonitorUrl } from '../utils/ssrfGuard.js';

async function makeUser(name, email, role) {
  const passwordHash = await bcrypt.hash('Pass1234', 10);
  const user = await User.create({ name, email, passwordHash, role, isActive: true });
  const res = await request(app).post('/api/auth/login').send({ email, password: 'Pass1234' });
  return { user, token: res.body.token };
}

describe('Phase 8 — Error Log Analyzer & API Health Monitor Security', () => {
  beforeAll(async () => {
    await connectDB(env.MONGODB_TEST_URI);
  });

  beforeEach(async () => {
    await Promise.all([User.deleteMany({}), Project.deleteMany({}), Monitor.deleteMany({})]);
  });

  afterAll(async () => {
    await Promise.all([User.deleteMany({}), Project.deleteMany({}), Monitor.deleteMany({})]);
    await disconnectDB();
  });

  it('groups repeated errors, detects warnings, timestamps, and stack traces', async () => {
    const dev = await makeUser('Dev', 'dev@p8.test', 'developer');

    const logText = [
      '2026-12-26T10:00:01Z WARN Deprecated API v1 called',
      '2026-12-26T10:00:02Z ERROR Database timeout after 5000ms',
      '    at connect (db.js:42:11)',
      '    at start (server.js:12:5)',
      '2026-12-26T10:00:05Z ERROR Database timeout after 5012ms',
      '2026-12-26T10:00:09Z ERROR TypeError: undefined is not a function',
    ].join('\n');

    const res = await request(app)
      .post('/api/logs/analyze')
      .set('Authorization', `Bearer ${dev.token}`)
      .send({ logText });

    expect(res.status).toBe(200);
    expect(res.body.analysis.summary.errorCount).toBe(3);
    expect(res.body.analysis.summary.warningCount).toBe(1);
    expect(res.body.analysis.summary.stackTraceBlocks).toBe(1);
    expect(res.body.analysis.groupedErrors[0].count).toBe(2);
    expect(res.body.analysis.timestamps.length).toBeGreaterThanOrEqual(3);
  });

  it('rejects unsupported executable file uploads on /api/logs/analyze', async () => {
    const dev = await makeUser('Dev', 'dev@p8.test', 'developer');
    const res = await request(app)
      .post('/api/logs/analyze')
      .set('Authorization', `Bearer ${dev.token}`)
      .attach('logFile', Buffer.from('echo hi'), {
        filename: 'script.sh',
        contentType: 'application/x-sh',
      });
    expect(res.status).toBe(400);
  });

  it('blocks SSRF targets: localhost, private CIDRs, cloud metadata, and non-http schemes', async () => {
    const blockedUrls = [
      'http://localhost:5000/api/health',
      'http://127.0.0.1:27017/',
      'http://169.254.169.254/latest/meta-data/',
      'http://10.0.0.1/internal',
      'http://192.168.1.10/admin',
      'http://172.16.0.5/status',
      'http://[::1]:5000/',
      'file:///etc/passwd',
    ];

    for (const url of blockedUrls) {
      await expect(assertSafeMonitorUrl(url, { resolveDns: false })).rejects.toThrow();
    }
  });

  it('rejects creating a monitor targeting localhost via API', async () => {
    const admin = await makeUser('Admin', 'admin@p8.test', 'admin');
    const proj = await Project.create({
      name: 'Ops',
      description: 'Monitoring target',
      owner: admin.user._id,
      members: [{ user: admin.user._id, projectRole: 'manager' }],
    });

    const res = await request(app)
      .post('/api/monitors')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        project: proj._id.toString(),
        name: 'Local API',
        url: 'http://127.0.0.1:5000/api/health',
      });
    expect(res.status).toBe(400);
  });
});
