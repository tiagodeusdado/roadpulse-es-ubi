const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const { initDb, hashPassword, verifyPassword } = require('./db');

const PORT = process.env.PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET || 'roadpulse-dev-secret-2026';

function signToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role, name: user.name },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

function optionalAuth(req, _res, next) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7);
    try {
      req.user = jwt.verify(token, JWT_SECRET);
    } catch (_err) {
      req.user = null;
    }
  }
  next();
}

function extractMentions(text) {
  const matches = String(text || '').match(/@([A-Za-zÀ-ÿ0-9_]+)/g) || [];
  return [...new Set(matches.map((m) => m.slice(1)))];
}

function daysBetween(startIso, endIso) {
  if (!startIso || !endIso) return null;
  const start = new Date(startIso).getTime();
  const end = new Date(endIso).getTime();
  if (Number.isNaN(start) || Number.isNaN(end)) return null;
  return Math.max(0, (end - start) / (1000 * 60 * 60 * 24));
}

function createApp(db) {
  const app = express();
  app.use(cors());
  app.use(express.json());
  app.use(optionalAuth);

  // Helper to enrich a list of feature rows
  function enrichFeatures(rows) {
    return rows.map((f) => {
      const voteRows = db.queryAll('SELECT user_id FROM votes WHERE feature_id = ?', [f.id]);
      const commentCount = db.queryOne('SELECT COUNT(*) AS cnt FROM comments WHERE feature_id = ?', [f.id]);
      const storyCount = db.queryOne('SELECT COUNT(*) AS cnt FROM user_stories WHERE feature_id = ?', [f.id]);
      return {
        ...f,
        votes_count: voteRows.length,
        voted_by: voteRows.map((v) => v.user_id),
        comments_count: commentCount ? commentCount.cnt : 0,
        stories_count: storyCount ? storyCount.cnt : 0,
      };
    });
  }

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'roadpulse-backend',
      timestamp: new Date().toISOString(),
    });
  });

  // Auth: Login
  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email e password são obrigatórios.' });
    }
    const user = db.queryOne('SELECT * FROM users WHERE email = ?', [email.trim()]);
    if (!user || !verifyPassword(password, user.password_hash)) {
      return res.status(401).json({ error: 'Credenciais inválidas.' });
    }
    const safeUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      team_name: user.team_name,
      created_at: user.created_at,
    };
    return res.json({ token: signToken(safeUser), user: safeUser });
  });

  // Auth: Register
  app.post('/api/auth/register', (req, res) => {
    const { name, email, password, role = 'Client', team_name = 'External Client' } = req.body || {};
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Nome, email e password são obrigatórios.' });
    }
    const allowedRoles = ['Client', 'ProductOwner', 'Developer'];
    const finalRole = allowedRoles.includes(role) ? role : 'Client';

    const existing = db.queryOne('SELECT id FROM users WHERE email = ?', [email.trim()]);
    if (existing) {
      return res.status(409).json({ error: 'Já existe um utilizador com este email.' });
    }

    const now = new Date().toISOString();
    const result = db.run(
      'INSERT INTO users (name, email, password_hash, role, team_name, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      [name.trim(), email.trim(), hashPassword(password), finalRole, team_name, now]
    );
    db.persist();

    const safeUser = db.queryOne(
      'SELECT id, name, email, role, team_name, created_at FROM users WHERE id = ?',
      [result.lastInsertRowid]
    );
    return res.status(201).json({ token: signToken(safeUser), user: safeUser });
  });

  // Users & Workspaces
  app.get('/api/users', (_req, res) => {
    const users = db.queryAll(
      'SELECT id, name, email, role, team_name, created_at FROM users ORDER BY id ASC'
    );
    res.json(users);
  });

  app.get('/api/workspaces', (_req, res) => {
    const workspaces = db.queryAll(`
      SELECT w.*, COUNT(f.id) AS features_count
      FROM workspaces w
      LEFT JOIN features f ON f.workspace_id = w.id
      GROUP BY w.id
      ORDER BY w.id ASC
    `);
    res.json(workspaces);
  });

  // Features: List with filters
  app.get('/api/features', (req, res) => {
    const { workspace_id, status, category, search } = req.query;
    const conditions = [];
    const params = [];

    if (workspace_id) {
      conditions.push('f.workspace_id = ?');
      params.push(Number(workspace_id));
    }
    if (status) {
      conditions.push('f.status = ?');
      params.push(status);
    }
    if (category) {
      conditions.push('f.category = ?');
      params.push(category);
    }
    if (search) {
      conditions.push('(LOWER(f.title) LIKE ? OR LOWER(f.description) LIKE ? OR LOWER(f.tags) LIKE ?)');
      const term = `%${String(search).toLowerCase()}%`;
      params.push(term, term, term);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = db.queryAll(
      `
      SELECT f.*,
             w.name AS workspace_name,
             au.name AS author_name,
             asg.name AS assignee_name,
             sp.name AS sprint_name,
             rl.version_tag AS release_tag
      FROM features f
      LEFT JOIN workspaces w ON w.id = f.workspace_id
      LEFT JOIN users au ON au.id = f.author_id
      LEFT JOIN users asg ON asg.id = f.assignee_id
      LEFT JOIN sprints sp ON sp.id = f.sprint_id
      LEFT JOIN releases rl ON rl.id = f.release_id
      ${whereClause}
      ORDER BY f.ai_priority_score DESC, f.id DESC
      `,
      params
    );

    res.json(enrichFeatures(rows));
  });

  // Features: Detail
  app.get('/api/features/:id', (req, res) => {
    const id = Number(req.params.id);
    const row = db.queryOne(
      `
      SELECT f.*,
             w.name AS workspace_name,
             au.name AS author_name,
             asg.name AS assignee_name,
             sp.name AS sprint_name,
             rl.version_tag AS release_tag
      FROM features f
      LEFT JOIN workspaces w ON w.id = f.workspace_id
      LEFT JOIN users au ON au.id = f.author_id
      LEFT JOIN users asg ON asg.id = f.assignee_id
      LEFT JOIN sprints sp ON sp.id = f.sprint_id
      LEFT JOIN releases rl ON rl.id = f.release_id
      WHERE f.id = ?
      `,
      [id]
    );

    if (!row) {
      return res.status(404).json({ error: 'Pedido de funcionalidade não encontrado.' });
    }

    const [enriched] = enrichFeatures([row]);
    const versions = db.queryAll(
      `
      SELECT fv.*, u.name AS editor_name
      FROM feature_versions fv
      LEFT JOIN users u ON u.id = fv.edited_by
      WHERE fv.feature_id = ?
      ORDER BY fv.version_number DESC
      `,
      [id]
    );

    const comments = db
      .queryAll(
        `
        SELECT c.*, u.name AS author_name, u.role AS author_role
        FROM comments c
        LEFT JOIN users u ON u.id = c.user_id
        WHERE c.feature_id = ?
        ORDER BY c.created_at ASC
        `,
        [id]
      )
      .map((c) => {
        let parsedMentions = [];
        try {
          parsedMentions = JSON.parse(c.mentions || '[]');
        } catch (_e) {
          parsedMentions = [];
        }
        return { ...c, mentions: parsedMentions };
      });

    const user_stories = db.queryAll(
      'SELECT * FROM user_stories WHERE feature_id = ? ORDER BY id ASC',
      [id]
    );

    const dependencies = db.queryAll(
      `
      SELECT fd.*, f.title AS depends_on_title, f.status AS depends_on_status
      FROM feature_dependencies fd
      JOIN features f ON f.id = fd.depends_on_feature_id
      WHERE fd.feature_id = ?
      `,
      [id]
    );

    return res.json({
      ...enriched,
      versions,
      comments,
      user_stories,
      dependencies,
    });
  });

  // Features: Create (+ v1 version)
  app.post('/api/features', (req, res) => {
    const {
      workspace_id = 1,
      author_id,
      title,
      description,
      category = 'Geral',
      tags = '',
      impact_score = 5,
      effort_score = 5,
    } = req.body || {};

    const resolvedAuthorId = author_id || (req.user && req.user.id) || 2;
    if (!title || !description) {
      return res.status(400).json({ error: 'Título e descrição são obrigatórios.' });
    }

    const now = new Date().toISOString();
    const result = db.run(
      `INSERT INTO features (
        workspace_id, author_id, title, description, category, tags, status,
        impact_score, effort_score, ai_priority_score, current_version, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, 'Submitted', ?, ?, 0, 1, ?)`,
      [Number(workspace_id), Number(resolvedAuthorId), title.trim(), description.trim(), category, tags, Number(impact_score), Number(effort_score), now]
    );

    const featureId = result.lastInsertRowid;
    db.run(
      'INSERT INTO feature_versions (feature_id, edited_by, version_number, title, description, change_note, created_at) VALUES (?, ?, 1, ?, ?, ?, ?)',
      [featureId, Number(resolvedAuthorId), title.trim(), description.trim(), 'Submissão inicial do pedido', now]
    );
    db.persist();

    const created = db.queryOne('SELECT * FROM features WHERE id = ?', [featureId]);
    const [enriched] = enrichFeatures([created]);
    return res.status(201).json(enriched);
  });

  // Features: Update (+ auto-increment feature_versions if title or description changes)
  app.put('/api/features/:id', (req, res) => {
    const id = Number(req.params.id);
    const existing = db.queryOne('SELECT * FROM features WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Pedido de funcionalidade não encontrado.' });
    }

    const body = req.body || {};
    const newTitle = body.title !== undefined ? String(body.title).trim() : existing.title;
    const newDescription = body.description !== undefined ? String(body.description).trim() : existing.description;
    const newCategory = body.category !== undefined ? body.category : existing.category;
    const newTags = body.tags !== undefined ? body.tags : existing.tags;
    const newStatus = body.status !== undefined ? body.status : existing.status;
    const newSprintId = body.sprint_id !== undefined ? (body.sprint_id ? Number(body.sprint_id) : null) : existing.sprint_id;
    const newReleaseId = body.release_id !== undefined ? (body.release_id ? Number(body.release_id) : null) : existing.release_id;
    const newAssigneeId = body.assignee_id !== undefined ? (body.assignee_id ? Number(body.assignee_id) : null) : existing.assignee_id;
    const newImpact = body.impact_score !== undefined ? Number(body.impact_score) : existing.impact_score;
    const newEffort = body.effort_score !== undefined ? Number(body.effort_score) : existing.effort_score;
    const newAiScore = body.ai_priority_score !== undefined ? Number(body.ai_priority_score) : existing.ai_priority_score;
    const newAiRationale = body.ai_rationale !== undefined ? body.ai_rationale : existing.ai_rationale;

    const now = new Date().toISOString();
    let approvedAt = existing.approved_at;
    let startedAt = existing.started_at;
    let releasedAt = existing.released_at;

    if (newStatus === 'Planned' && !approvedAt) approvedAt = now;
    if (newStatus === 'In Progress') {
      if (!approvedAt) approvedAt = now;
      if (!startedAt) startedAt = now;
    }
    if (newStatus === 'Released') {
      if (!approvedAt) approvedAt = now;
      if (!startedAt) startedAt = now;
      if (!releasedAt) releasedAt = now;
    }

    const contentChanged = newTitle !== existing.title || newDescription !== existing.description;
    const nextVersion = contentChanged ? existing.current_version + 1 : existing.current_version;

    db.run(
      `UPDATE features SET
        title = ?, description = ?, category = ?, tags = ?, status = ?,
        sprint_id = ?, release_id = ?, assignee_id = ?,
        impact_score = ?, effort_score = ?, ai_priority_score = ?, ai_rationale = ?,
        current_version = ?, approved_at = ?, started_at = ?, released_at = ?
      WHERE id = ?`,
      [
        newTitle,
        newDescription,
        newCategory,
        newTags,
        newStatus,
        newSprintId,
        newReleaseId,
        newAssigneeId,
        newImpact,
        newEffort,
        newAiScore,
        newAiRationale,
        nextVersion,
        approvedAt,
        startedAt,
        releasedAt,
        id,
      ]
    );

    if (contentChanged) {
      const editorId = body.edited_by || (req.user && req.user.id) || existing.author_id;
      const changeNote = body.change_note || 'Atualização de especificação';
      db.run(
        'INSERT INTO feature_versions (feature_id, edited_by, version_number, title, description, change_note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [id, Number(editorId), nextVersion, newTitle, newDescription, changeNote, now]
      );
    }

    db.persist();
    const updated = db.queryOne('SELECT * FROM features WHERE id = ?', [id]);
    const [enriched] = enrichFeatures([updated]);
    return res.json(enriched);
  });

  // Vote toggle
  app.post('/api/features/:id/vote', (req, res) => {
    const featureId = Number(req.params.id);
    const feature = db.queryOne('SELECT id FROM features WHERE id = ?', [featureId]);
    if (!feature) {
      return res.status(404).json({ error: 'Pedido de funcionalidade não encontrado.' });
    }

    const userId = Number((req.body && req.body.user_id) || (req.user && req.user.id) || 2);
    const existingVote = db.queryOne(
      'SELECT id FROM votes WHERE feature_id = ? AND user_id = ?',
      [featureId, userId]
    );

    let voted;
    if (existingVote) {
      db.run('DELETE FROM votes WHERE id = ?', [existingVote.id]);
      voted = false;
    } else {
      db.run('INSERT INTO votes (feature_id, user_id, created_at) VALUES (?, ?, ?)', [
        featureId,
        userId,
        new Date().toISOString(),
      ]);
      voted = true;
    }

    db.persist();
    const countRow = db.queryOne('SELECT COUNT(*) AS cnt FROM votes WHERE feature_id = ?', [featureId]);
    return res.json({
      feature_id: featureId,
      user_id: userId,
      voted,
      votes_count: countRow ? countRow.cnt : 0,
    });
  });

  // Comments with @mentions detection
  app.post('/api/features/:id/comments', (req, res) => {
    const featureId = Number(req.params.id);
    const feature = db.queryOne('SELECT id FROM features WHERE id = ?', [featureId]);
    if (!feature) {
      return res.status(404).json({ error: 'Pedido de funcionalidade não encontrado.' });
    }

    const { content, user_id } = req.body || {};
    if (!content || !String(content).trim()) {
      return res.status(400).json({ error: 'O conteúdo do comentário é obrigatório.' });
    }

    const resolvedUserId = Number(user_id || (req.user && req.user.id) || 2);
    const mentions = extractMentions(content);
    const now = new Date().toISOString();

    const result = db.run(
      'INSERT INTO comments (feature_id, user_id, content, mentions, created_at) VALUES (?, ?, ?, ?, ?)',
      [featureId, resolvedUserId, String(content).trim(), JSON.stringify(mentions), now]
    );
    db.persist();

    const created = db.queryOne(
      `
      SELECT c.*, u.name AS author_name, u.role AS author_role
      FROM comments c
      LEFT JOIN users u ON u.id = c.user_id
      WHERE c.id = ?
      `,
      [result.lastInsertRowid]
    );

    return res.status(201).json({
      ...created,
      mentions,
    });
  });

  // AI Prioritize
  app.post('/api/features/:id/ai-prioritize', (req, res) => {
    const featureId = Number(req.params.id);
    const feature = db.queryOne('SELECT * FROM features WHERE id = ?', [featureId]);
    if (!feature) {
      return res.status(404).json({ error: 'Pedido de funcionalidade não encontrado.' });
    }

    const body = req.body || {};
    const impact = body.impact_score !== undefined ? Number(body.impact_score) : feature.impact_score;
    const effort = body.effort_score !== undefined ? Number(body.effort_score) : feature.effort_score;
    const votesRow = db.queryOne('SELECT COUNT(*) AS cnt FROM votes WHERE feature_id = ?', [featureId]);
    const votesCount = votesRow ? votesRow.cnt : 0;

    // Weighted heuristic score (0 - 100)
    const rawScore = impact * 8.5 - effort * 3.2 + votesCount * 4.5 + 20;
    const aiScore = Math.max(0, Math.min(100, Math.round(rawScore * 10) / 10));

    let tier = 'Prioridade Média';
    if (aiScore >= 80) tier = 'Quick Win / Alta Prioridade';
    else if (aiScore < 45) tier = 'Baixa Prioridade';

    const rationale = `${tier} (Score ${aiScore}/100): Impacto ${impact}/10 vs. Esforço ${effort}/10, apoiado por ${votesCount} voto(s) da comunidade na categoria "${feature.category}".`;

    db.run(
      'UPDATE features SET impact_score = ?, effort_score = ?, ai_priority_score = ?, ai_rationale = ? WHERE id = ?',
      [impact, effort, aiScore, rationale, featureId]
    );
    db.persist();

    const updated = db.queryOne('SELECT * FROM features WHERE id = ?', [featureId]);
    const [enriched] = enrichFeatures([updated]);
    return res.json(enriched);
  });

  // AI Generate User Stories
  app.post('/api/features/:id/generate-stories', (req, res) => {
    const featureId = Number(req.params.id);
    const feature = db.queryOne('SELECT * FROM features WHERE id = ?', [featureId]);
    if (!feature) {
      return res.status(404).json({ error: 'Pedido de funcionalidade não encontrado.' });
    }

    const generated = [
      {
        title: `${feature.title} — Fluxo Principal`,
        story_text: `Como Utilizador do módulo ${feature.category}, quero utilizar "${feature.title}", para resolver a necessidade descrita no pedido #${featureId}.`,
        acceptance_criteria: `Dado que o utilizador acede à área ${feature.category}, quando interage com "${feature.title}", então o sistema valida os dados e persiste o resultado sem erros (<300ms).`,
        story_points: Math.max(2, Math.min(8, Math.round(feature.effort_score * 0.6))),
      },
      {
        title: `${feature.title} — Validação & Rastreabilidade`,
        story_text: `Como Product Owner, quero validar métricas e permissões associadas a "${feature.title}", para garantir conformidade com o roadmap e critérios de qualidade.`,
        acceptance_criteria: `Controlo de acesso RBAC aplicado; registo de auditoria/estado atualizado; cobertura de testes unitários para o fluxo principal.`,
        story_points: Math.max(1, Math.min(5, Math.round(feature.effort_score * 0.4))),
      },
    ];

    const createdStories = [];
    for (const st of generated) {
      const resInsert = db.run(
        'INSERT INTO user_stories (feature_id, title, story_text, acceptance_criteria, story_points, status, generated_by_ai) VALUES (?, ?, ?, ?, ?, ?, 1)',
        [featureId, st.title, st.story_text, st.acceptance_criteria, st.story_points, 'To Do']
      );
      createdStories.push(db.queryOne('SELECT * FROM user_stories WHERE id = ?', [resInsert.lastInsertRowid]));
    }

    if (feature.status === 'Submitted' || feature.status === 'Under Review') {
      const now = new Date().toISOString();
      db.run(
        "UPDATE features SET status = 'Planned', approved_at = COALESCE(approved_at, ?) WHERE id = ?",
        [now, featureId]
      );
    }

    db.persist();
    const updatedFeature = db.queryOne('SELECT * FROM features WHERE id = ?', [featureId]);
    const [enriched] = enrichFeatures([updatedFeature]);
    return res.status(201).json({
      feature: enriched,
      user_stories: createdStories,
    });
  });

  // Sprints
  app.get('/api/sprints', (_req, res) => {
    const sprints = db.queryAll(`
      SELECT s.*, COUNT(f.id) AS features_count
      FROM sprints s
      LEFT JOIN features f ON f.sprint_id = s.id
      GROUP BY s.id
      ORDER BY s.id ASC
    `);
    res.json(sprints);
  });

  app.post('/api/sprints', (req, res) => {
    const { name, goal = '', start_date = null, end_date = null, status = 'Planned' } = req.body || {};
    if (!name) {
      return res.status(400).json({ error: 'Nome do sprint é obrigatório.' });
    }
    const result = db.run(
      'INSERT INTO sprints (name, goal, start_date, end_date, status) VALUES (?, ?, ?, ?, ?)',
      [name.trim(), goal, start_date, end_date, status]
    );
    db.persist();
    const created = db.queryOne('SELECT * FROM sprints WHERE id = ?', [result.lastInsertRowid]);
    return res.status(201).json(created);
  });

  // Releases
  app.get('/api/releases', (_req, res) => {
    const releases = db.queryAll(`
      SELECT r.*,
             COUNT(f.id) AS total_features,
             SUM(CASE WHEN f.status = 'Released' THEN 1 ELSE 0 END) AS released_features
      FROM releases r
      LEFT JOIN features f ON f.release_id = r.id
      GROUP BY r.id
      ORDER BY r.target_date ASC, r.id ASC
    `);
    res.json(
      releases.map((r) => ({
        ...r,
        completion_rate: r.total_features > 0 ? Math.round((r.released_features / r.total_features) * 100) : 0,
      }))
    );
  });

  app.post('/api/releases', (req, res) => {
    const {
      version_tag,
      title,
      milestone_name = '',
      target_date = null,
      status = 'Planned',
    } = req.body || {};
    if (!version_tag || !title) {
      return res.status(400).json({ error: 'version_tag e title são obrigatórios.' });
    }
    const result = db.run(
      'INSERT INTO releases (version_tag, title, milestone_name, target_date, status) VALUES (?, ?, ?, ?, ?)',
      [version_tag.trim(), title.trim(), milestone_name, target_date, status]
    );
    db.persist();
    const created = db.queryOne('SELECT * FROM releases WHERE id = ?', [result.lastInsertRowid]);
    return res.status(201).json(created);
  });

  // Dependencies
  app.get('/api/dependencies', (_req, res) => {
    const deps = db.queryAll(`
      SELECT fd.*,
             f1.title AS feature_title,
             f1.status AS feature_status,
             f2.title AS depends_on_title,
             f2.status AS depends_on_status
      FROM feature_dependencies fd
      JOIN features f1 ON f1.id = fd.feature_id
      JOIN features f2 ON f2.id = fd.depends_on_feature_id
      ORDER BY fd.id ASC
    `);
    res.json(deps);
  });

  app.post('/api/dependencies', (req, res) => {
    const { feature_id, depends_on_feature_id, dependency_type = 'RelatesTo' } = req.body || {};
    if (!feature_id || !depends_on_feature_id) {
      return res.status(400).json({ error: 'feature_id e depends_on_feature_id são obrigatórios.' });
    }
    if (Number(feature_id) === Number(depends_on_feature_id)) {
      return res.status(400).json({ error: 'Uma funcionalidade não pode depender de si própria.' });
    }
    const allowed = ['Blocks', 'RelatesTo'];
    const finalType = allowed.includes(dependency_type) ? dependency_type : 'RelatesTo';

    const result = db.run(
      'INSERT INTO feature_dependencies (feature_id, depends_on_feature_id, dependency_type) VALUES (?, ?, ?)',
      [Number(feature_id), Number(depends_on_feature_id), finalType]
    );
    db.persist();
    const created = db.queryOne('SELECT * FROM feature_dependencies WHERE id = ?', [result.lastInsertRowid]);
    return res.status(201).json(created);
  });

  // Engineering Metrics Dashboard
  app.get('/api/metrics', (_req, res) => {
    const allFeatures = db.queryAll('SELECT * FROM features');
    const totalSubmitted = allFeatures.length;

    const approvedStatuses = new Set(['Planned', 'In Progress', 'Released']);
    const approvedCount = allFeatures.filter((f) => approvedStatuses.has(f.status)).length;
    const rejectedCount = allFeatures.filter((f) => f.status === 'Rejected').length;
    const releasedCount = allFeatures.filter((f) => f.status === 'Released').length;
    const inProgressCount = allFeatures.filter((f) => f.status === 'In Progress').length;

    const leadTimes = allFeatures
      .filter((f) => f.status === 'Released' && f.created_at && f.released_at)
      .map((f) => daysBetween(f.created_at, f.released_at))
      .filter((v) => v !== null);

    const cycleTimes = allFeatures
      .filter((f) => f.status === 'Released' && f.started_at && f.released_at)
      .map((f) => daysBetween(f.started_at, f.released_at))
      .filter((v) => v !== null);

    const avgLeadTimeDays =
      leadTimes.length > 0
        ? Math.round((leadTimes.reduce((a, b) => a + b, 0) / leadTimes.length) * 10) / 10
        : 0;
    const avgCycleTimeDays =
      cycleTimes.length > 0
        ? Math.round((cycleTimes.reduce((a, b) => a + b, 0) / cycleTimes.length) * 10) / 10
        : 0;

    const featuresPerRelease = db
      .queryAll(`
        SELECT r.id AS release_id, r.version_tag, r.title, r.status, r.target_date,
               COUNT(f.id) AS total_features,
               SUM(CASE WHEN f.status = 'Released' THEN 1 ELSE 0 END) AS released_features
        FROM releases r
        LEFT JOIN features f ON f.release_id = r.id
        GROUP BY r.id
        ORDER BY r.id ASC
      `)
      .map((r) => ({
        ...r,
        completion_rate: r.total_features > 0 ? Math.round((r.released_features / r.total_features) * 100) : 0,
      }));

    const teamWorkload = db.queryAll(`
      SELECT u.id AS user_id, u.name, u.role, u.team_name,
             COUNT(f.id) AS assigned_features,
             SUM(CASE WHEN f.status IN ('Planned', 'In Progress') THEN 1 ELSE 0 END) AS active_features
      FROM users u
      LEFT JOIN features f ON f.assignee_id = u.id
      WHERE u.role IN ('Developer', 'ProductOwner')
      GROUP BY u.id
      ORDER BY assigned_features DESC, u.id ASC
    `);

    const activeTotal = allFeatures.filter((f) => f.status !== 'Rejected').length;
    const statusBreakdown = {
      Submitted: allFeatures.filter((f) => f.status === 'Submitted').length,
      'Under Review': allFeatures.filter((f) => f.status === 'Under Review').length,
      Planned: allFeatures.filter((f) => f.status === 'Planned').length,
      'In Progress': inProgressCount,
      Released: releasedCount,
      Rejected: rejectedCount,
    };

    const roadmapProgress = {
      completionPercentage: activeTotal > 0 ? Math.round((releasedCount / activeTotal) * 100) : 0,
      activeFeatures: activeTotal,
      releasedFeatures: releasedCount,
      byStatus: statusBreakdown,
    };

    const recentComments = db.queryAll(`
      SELECT c.id, c.feature_id, c.content, c.mentions, c.created_at,
             u.name AS actor_name, f.title AS feature_title
      FROM comments c
      JOIN users u ON u.id = c.user_id
      JOIN features f ON f.id = c.feature_id
      ORDER BY c.created_at DESC
      LIMIT 6
    `);

    const recentVersions = db.queryAll(`
      SELECT fv.id, fv.feature_id, fv.version_number, fv.change_note, fv.created_at,
             u.name AS actor_name, f.title AS feature_title
      FROM feature_versions fv
      JOIN users u ON u.id = fv.edited_by
      JOIN features f ON f.id = fv.feature_id
      ORDER BY fv.created_at DESC
      LIMIT 6
    `);

    const notifications = [
      ...recentComments.map((c) => ({
        id: `comment-${c.id}`,
        type: 'comment',
        feature_id: c.feature_id,
        feature_title: c.feature_title,
        actor_name: c.actor_name,
        message: c.content,
        created_at: c.created_at,
      })),
      ...recentVersions.map((v) => ({
        id: `version-${v.id}`,
        type: 'version',
        feature_id: v.feature_id,
        feature_title: v.feature_title,
        actor_name: v.actor_name,
        message: `v${v.version_number}: ${v.change_note}`,
        created_at: v.created_at,
      })),
    ]
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, 10);

    res.json({
      totalSubmitted,
      approvedCount,
      rejectedCount,
      releasedCount,
      inProgressCount,
      avgLeadTimeDays,
      avgCycleTimeDays,
      featuresPerRelease,
      teamWorkload,
      roadmapProgress,
      notifications,
    });
  });

  return app;
}

async function startServer() {
  const db = await initDb();
  const app = createApp(db);
  return new Promise((resolve) => {
    const server = app.listen(PORT, () => {
      console.log(`RoadPulse REST API running on http://localhost:${PORT}`);
      resolve({ app, server, db });
    });
  });
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error('Failed to start RoadPulse server:', err);
    process.exit(1);
  });
}

module.exports = {
  createApp,
  startServer,
};
