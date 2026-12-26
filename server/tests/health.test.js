import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../app.js';

describe('Phase 1 — API Foundation', () => {
  it('GET /api/health returns 200 with service metadata', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.service).toBe('BugFlow AI API');
    expect(res.body.database).toHaveProperty('status');
    expect(res.body).toHaveProperty('aiConfigured');
    expect(res.body).not.toHaveProperty('JWT_SECRET');
    expect(res.body).not.toHaveProperty('AI_API_KEY');
  });

  it('returns 404 JSON for unknown routes', async () => {
    const res = await request(app).get('/api/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/Route not found/i);
  });

  it('returns 400 JSON for malformed JSON body', async () => {
    const res = await request(app)
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send('{ bad json');

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/Malformed JSON/i);
  });
});
