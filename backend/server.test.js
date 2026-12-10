const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { initDb } = require('./db');
const { createApp } = require('./server');

describe('RoadPulse REST API', () => {
  let db;
  let server;
  let baseUrl;

  before(async () => {
    db = await initDb(':memory:');
    const app = createApp(db);
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(() => {
    if (server) server.close();
    if (db) db.close();
  });

  it('GET /api/health returns ok status', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, 'ok');
    assert.equal(body.service, 'roadpulse-backend');
  });

  it('POST /api/auth/login authenticates seeded user and rejects wrong password', async () => {
    const okRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'sofia@roadpulse.io', password: '123456' }),
    });
    assert.equal(okRes.status, 200);
    const okBody = await okRes.json();
    assert.ok(okBody.token);
    assert.equal(okBody.user.role, 'ProductOwner');

    const badRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'sofia@roadpulse.io', password: 'wrong' }),
    });
    assert.equal(badRes.status, 401);
  });

  it('GET /api/features returns 12 seeded features and supports filters', async () => {
    const res = await fetch(`${baseUrl}/api/features`);
    assert.equal(res.status, 200);
    const features = await res.json();
    assert.equal(features.length, 12);

    const releasedRes = await fetch(`${baseUrl}/api/features?status=Released`);
    const released = await releasedRes.json();
    assert.equal(released.length, 3);

    const searchRes = await fetch(`${baseUrl}/api/features?search=SSO`);
    const searched = await searchRes.json();
    assert.ok(searched.length >= 1);
    assert.match(searched[0].title, /SSO/);
  });

  it('POST & PUT /api/features creates v1 and increments version on edit', async () => {
    const createRes = await fetch(`${baseUrl}/api/features`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        workspace_id: 1,
        author_id: 2,
        title: 'Suporte a Webhooks',
        description: 'Enviar eventos de mudança de estado para URLs externos.',
        category: 'Integrações',
        tags: 'webhooks,api',
      }),
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    assert.equal(created.current_version, 1);
    assert.equal(created.status, 'Submitted');

    const updateRes = await fetch(`${baseUrl}/api/features/${created.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Suporte a Webhooks Seguros (HMAC)',
        edited_by: 1,
        change_note: 'Adicionada assinatura HMAC',
      }),
    });
    assert.equal(updateRes.status, 200);
    const updated = await updateRes.json();
    assert.equal(updated.current_version, 2);

    const detailRes = await fetch(`${baseUrl}/api/features/${created.id}`);
    const detail = await detailRes.json();
    assert.equal(detail.versions.length, 2);
    assert.equal(detail.versions[0].version_number, 2);
  });

  it('POST /api/features/:id/vote toggles vote per user', async () => {
    const res1 = await fetch(`${baseUrl}/api/features/10/vote`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: 3 }),
    });
    assert.equal(res1.status, 200);
    const body1 = await res1.json();
    assert.equal(body1.voted, true);
    const countAfterVote = body1.votes_count;

    const res2 = await fetch(`${baseUrl}/api/features/10/vote`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: 3 }),
    });
    assert.equal(res2.status, 200);
    const body2 = await res2.json();
    assert.equal(body2.voted, false);
    assert.equal(body2.votes_count, countAfterVote - 1);
  });

  it('POST /api/features/:id/ai-prioritize and generate-stories work end-to-end', async () => {
    const prioRes = await fetch(`${baseUrl}/api/features/10/ai-prioritize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ impact_score: 9, effort_score: 4 }),
    });
    assert.equal(prioRes.status, 200);
    const prioBody = await prioRes.json();
    assert.ok(prioBody.ai_priority_score > 0);
    assert.ok(prioBody.ai_rationale.includes('Score'));

    const storiesRes = await fetch(`${baseUrl}/api/features/10/generate-stories`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });
    assert.equal(storiesRes.status, 201);
    const storiesBody = await storiesRes.json();
    assert.equal(storiesBody.user_stories.length, 2);
    assert.match(storiesBody.user_stories[0].story_text, /^Como /);
    assert.equal(storiesBody.feature.status, 'Planned');
  });

  it('POST /api/features/:id/comments extracts @mentions', async () => {
    const res = await fetch(`${baseUrl}/api/features/4/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user_id: 2,
        content: 'Excelente progresso @Sofia e @Rafael!',
      }),
    });
    assert.equal(res.status, 201);
    const comment = await res.json();
    assert.deepEqual(comment.mentions, ['Sofia', 'Rafael']);
  });

  it('GET /api/metrics returns all required engineering metrics', async () => {
    const res = await fetch(`${baseUrl}/api/metrics`);
    assert.equal(res.status, 200);
    const metrics = await res.json();
    assert.ok(metrics.totalSubmitted >= 12);
    assert.ok(typeof metrics.approvedCount === 'number');
    assert.ok(typeof metrics.rejectedCount === 'number');
    assert.ok(typeof metrics.releasedCount === 'number');
    assert.ok(typeof metrics.inProgressCount === 'number');
    assert.ok(metrics.avgLeadTimeDays > 0);
    assert.ok(metrics.avgCycleTimeDays > 0);
    assert.ok(Array.isArray(metrics.featuresPerRelease));
    assert.ok(Array.isArray(metrics.teamWorkload));
    assert.ok(metrics.roadmapProgress && typeof metrics.roadmapProgress.completionPercentage === 'number');
    assert.ok(Array.isArray(metrics.notifications));
  });
});
