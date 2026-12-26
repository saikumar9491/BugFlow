import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import app from '../app.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import User from '../models/User.js';

describe('Phase 2 — Authentication & Role-Based Authorization', () => {
  beforeAll(async () => {
    await connectDB(env.MONGODB_TEST_URI);
  });

  beforeEach(async () => {
    await User.deleteMany({});
  });

  afterAll(async () => {
    await User.deleteMany({});
    await disconnectDB();
  });

  const devPayload = {
    name: 'Dev One',
    email: 'dev1@bugflow.test',
    password: 'Password123',
    role: 'developer',
  };

  const testerPayload = {
    name: 'Tester One',
    email: 'tester1@bugflow.test',
    password: 'Password123',
    role: 'tester',
  };

  async function createAdmin() {
    const passwordHash = await bcrypt.hash('AdminPass123', 10);
    const admin = await User.create({
      name: 'Test Admin',
      email: 'admin@bugflow.test',
      passwordHash,
      role: 'admin',
      isActive: true,
    });
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@bugflow.test', password: 'AdminPass123' });
    return { admin, token: loginRes.body.token };
  }

  it('registers a developer and returns JWT without passwordHash', async () => {
    const res = await request(app).post('/api/auth/register').send(devPayload);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.role).toBe('developer');
    expect(res.body.user.email).toBe('dev1@bugflow.test');
    expect(res.body.user).not.toHaveProperty('passwordHash');
  });

  it('registers a tester successfully', async () => {
    const res = await request(app).post('/api/auth/register').send(testerPayload);

    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('tester');
  });

  it('rejects self-registration as admin', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...devPayload, email: 'hacker@bugflow.test', role: 'admin' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/developer or tester/i);
  });

  it('rejects duplicate email registration with 409', async () => {
    await request(app).post('/api/auth/register').send(devPayload);
    const res = await request(app).post('/api/auth/register').send(devPayload);

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it('logs in with valid credentials and rejects invalid password', async () => {
    await request(app).post('/api/auth/register').send(devPayload);

    const ok = await request(app)
      .post('/api/auth/login')
      .send({ email: devPayload.email, password: devPayload.password });
    expect(ok.status).toBe(200);
    expect(ok.body.token).toBeTruthy();

    const bad = await request(app)
      .post('/api/auth/login')
      .send({ email: devPayload.email, password: 'WrongPassword1' });
    expect(bad.status).toBe(401);
  });

  it('protects /api/auth/me from unauthenticated access', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  it('allows authenticated user to read and update profile and change password', async () => {
    const reg = await request(app).post('/api/auth/register').send(devPayload);
    const token = reg.body.token;

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.email).toBe(devPayload.email);

    const upd = await request(app)
      .patch('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Dev Updated', jobTitle: 'Senior Engineer' });
    expect(upd.status).toBe(200);
    expect(upd.body.user.name).toBe('Dev Updated');
    expect(upd.body.user.jobTitle).toBe('Senior Engineer');

    const pwd = await request(app)
      .patch('/api/auth/me/password')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: devPayload.password, newPassword: 'NewPassword456' });
    expect(pwd.status).toBe(200);

    const relogin = await request(app)
      .post('/api/auth/login')
      .send({ email: devPayload.email, password: 'NewPassword456' });
    expect(relogin.status).toBe(200);
  });

  it('blocks non-admin users from /api/users', async () => {
    const reg = await request(app).post('/api/auth/register').send(testerPayload);
    const res = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${reg.body.token}`);

    expect(res.status).toBe(403);
  });

  it('allows admin to list users, update role, and deactivate user (who then cannot log in)', async () => {
    const { admin, token: adminToken } = await createAdmin();
    const devReg = await request(app).post('/api/auth/register').send(devPayload);
    const devId = devReg.body.user._id;

    const listRes = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.users.length).toBe(2);

    const roleRes = await request(app)
      .patch(`/api/users/${devId}/role`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'tester' });
    expect(roleRes.status).toBe(200);
    expect(roleRes.body.user.role).toBe('tester');

    const deactivateRes = await request(app)
      .patch(`/api/users/${devId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false });
    expect(deactivateRes.status).toBe(200);
    expect(deactivateRes.body.user.isActive).toBe(false);

    const blockedLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: devPayload.email, password: devPayload.password });
    expect(blockedLogin.status).toBe(403);

    // Admin cannot demote self
    const selfDemote = await request(app)
      .patch(`/api/users/${admin._id}/role`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'developer' });
    expect(selfDemote.status).toBe(400);
  });
});
