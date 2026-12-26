import { describe, it, expect, beforeAll, beforeEach, afterAll, vi } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import app from '../app.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import User from '../models/User.js';
import Project from '../models/Project.js';
import Bug from '../models/Bug.js';
import AIAnalysis from '../models/AIAnalysis.js';
import { analyzeBugWithAI } from '../services/aiService.js';

async function makeUser(name, email, role) {
  const passwordHash = await bcrypt.hash('Pass1234', 10);
  const user = await User.create({ name, email, passwordHash, role, isActive: true });
  const res = await request(app).post('/api/auth/login').send({ email, password: 'Pass1234' });
  return { user, token: res.body.token };
}

describe('Phase 6 — AI Analyzer, Priority Recommendation & Duplicate Detection', () => {
  beforeAll(async () => {
    await connectDB(env.MONGODB_TEST_URI);
  });

  beforeEach(async () => {
    await Promise.all([
      User.deleteMany({}),
      Project.deleteMany({}),
      Bug.deleteMany({}),
      AIAnalysis.deleteMany({}),
    ]);
    vi.restoreAllMocks();
  });

  afterAll(async () => {
    await Promise.all([
      User.deleteMany({}),
      Project.deleteMany({}),
      Bug.deleteMany({}),
      AIAnalysis.deleteMany({}),
    ]);
    await disconnectDB();
  });

  it('detects duplicate bugs strictly within the same project', async () => {
    const admin = await makeUser('Admin', 'admin@p6.test', 'admin');
    const p1 = await Project.create({
      name: 'Web App',
      description: 'Frontend app',
      owner: admin.user._id,
      members: [{ user: admin.user._id, projectRole: 'manager' }],
    });
    const p2 = await Project.create({
      name: 'Mobile App',
      description: 'Other app',
      owner: admin.user._id,
      members: [{ user: admin.user._id, projectRole: 'manager' }],
    });

    await Bug.create([
      {
        bugId: 'BUG-001',
        title: 'Login button not working on Safari',
        description: 'Clicking the login submit button on Safari does nothing.',
        project: p1._id,
        reporter: admin.user._id,
      },
      {
        bugId: 'BUG-002',
        title: 'Login button not working on Safari',
        description: 'Same text but inside a different project.',
        project: p2._id,
        reporter: admin.user._id,
      },
    ]);

    const res = await request(app)
      .post('/api/bugs/check-duplicates')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        project: p1._id.toString(),
        title: 'Login button fails on Safari',
        description: 'When clicking login submit button on Safari nothing happens.',
      });

    expect(res.status).toBe(200);
    expect(res.body.matches.length).toBe(1);
    expect(res.body.matches[0].bugId).toBe('BUG-001');
    expect(res.body.matches[0].similarityScore).toBeGreaterThanOrEqual(40);
  });

  it('recommends accurate priorities using rule-based analysis without needing an AI key', async () => {
    const admin = await makeUser('Admin', 'admin@p6.test', 'admin');

    const crit = await request(app)
      .post('/api/bugs/recommend-priority')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ title: 'Application crashes for all users after update' });
    expect(crit.body.recommendedPriority).toBe('Critical');

    const high = await request(app)
      .post('/api/bugs/recommend-priority')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ title: 'Login functionality is unavailable' });
    expect(high.body.recommendedPriority).toBe('High');

    const med = await request(app)
      .post('/api/bugs/recommend-priority')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ title: 'Search filter is not functioning correctly' });
    expect(med.body.recommendedPriority).toBe('Medium');

    const low = await request(app)
      .post('/api/bugs/recommend-priority')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ title: 'Minor text alignment issue on footer' });
    expect(low.body.recommendedPriority).toBe('Low');
  });

  it('returns 503 cleanly when AI key is not configured', async () => {
    const prevKey = env.AI_API_KEY;
    const prevModel = env.AI_MODEL;
    env.AI_API_KEY = '';
    env.AI_MODEL = '';

    try {
      const admin = await makeUser('Admin', 'admin@p6.test', 'admin');

      const statusRes = await request(app)
        .get('/api/ai/status')
        .set('Authorization', `Bearer ${admin.token}`);
      expect(statusRes.status).toBe(200);
      expect(statusRes.body.configured).toBe(false);

      const analyzeRes = await request(app)
        .post('/api/ai/analyze')
        .set('Authorization', `Bearer ${admin.token}`)
        .send({ errorMessage: "TypeError: Cannot read properties of undefined (reading 'map')" });
      expect(analyzeRes.status).toBe(503);
      expect(analyzeRes.body.success).toBe(false);
    } finally {
      env.AI_API_KEY = prevKey;
      env.AI_MODEL = prevModel;
    }
  });

  it('validates structured AI output and handles rate limits and invalid JSON', async () => {
    const prevProvider = env.AI_PROVIDER;
    const prevKey = env.AI_API_KEY;
    const prevModel = env.AI_MODEL;
    env.AI_PROVIDER = 'gemini';
    env.AI_API_KEY = 'test-fake-key';
    env.AI_MODEL = 'gemini-test-model';

    try {
      const validBody = {
        errorExplanation: 'Array is undefined during render.',
        rootCauses: ['State initialized without default array.'],
        suggestedSolutions: ['Use useState([]) and guard API response.'],
        recommendedCode: 'const [items, setItems] = useState([]);',
        suggestedSeverity: 'Major',
        suggestedPriority: 'High',
        debuggingSteps: ['Log API response shape.'],
        recommendedTestCases: ['Verify empty state renders.'],
        potentialSideEffects: ['Check loading indicator logic.'],
      };

      // Valid response
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          candidates: [{ content: { parts: [{ text: JSON.stringify(validBody) }] } }],
        }),
      });
      const ok = await analyzeBugWithAI({ errorMessage: 'cannot read map' });
      expect(ok.result.suggestedPriority).toBe('High');

      // 429 rate limit
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
        ok: false,
        status: 429,
      });
      await expect(analyzeBugWithAI({ errorMessage: 'x' })).rejects.toThrow(/rate limit/i);

      // Invalid JSON
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          candidates: [{ content: { parts: [{ text: 'not valid json {{{' }] } }],
        }),
      });
      await expect(analyzeBugWithAI({ errorMessage: 'x' })).rejects.toThrow(/invalid JSON/i);
    } finally {
      env.AI_PROVIDER = prevProvider;
      env.AI_API_KEY = prevKey;
      env.AI_MODEL = prevModel;
    }
  });
});
