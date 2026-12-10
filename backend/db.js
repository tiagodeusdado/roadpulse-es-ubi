const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const initSqlJs = require('sql.js');

const DEFAULT_DB_PATH = path.join(__dirname, 'roadpulse.sqlite');

function hashPassword(password) {
  return crypto.scryptSync(String(password), 'roadpulse-salt-2026', 32).toString('hex');
}

function verifyPassword(password, hash) {
  return hashPassword(password) === hash;
}

function createSchema(db) {
  db.run(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('Client', 'ProductOwner', 'Developer')),
      team_name TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS workspaces (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sprints (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      goal TEXT,
      start_date TEXT,
      end_date TEXT,
      status TEXT NOT NULL CHECK(status IN ('Planned', 'Active', 'Completed'))
    );

    CREATE TABLE IF NOT EXISTS releases (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      version_tag TEXT NOT NULL,
      title TEXT NOT NULL,
      milestone_name TEXT,
      target_date TEXT,
      status TEXT NOT NULL CHECK(status IN ('Planned', 'In Progress', 'Released'))
    );

    CREATE TABLE IF NOT EXISTS features (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
      author_id INTEGER NOT NULL REFERENCES users(id),
      assignee_id INTEGER REFERENCES users(id),
      release_id INTEGER REFERENCES releases(id),
      sprint_id INTEGER REFERENCES sprints(id),
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      category TEXT NOT NULL,
      tags TEXT DEFAULT '',
      status TEXT NOT NULL CHECK(status IN ('Submitted', 'Under Review', 'Planned', 'In Progress', 'Released', 'Rejected')),
      impact_score INTEGER DEFAULT 5,
      effort_score INTEGER DEFAULT 5,
      ai_priority_score REAL DEFAULT 0,
      ai_rationale TEXT,
      current_version INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      approved_at TEXT,
      started_at TEXT,
      released_at TEXT
    );

    CREATE TABLE IF NOT EXISTS feature_versions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      feature_id INTEGER NOT NULL REFERENCES features(id) ON DELETE CASCADE,
      edited_by INTEGER NOT NULL REFERENCES users(id),
      version_number INTEGER NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      change_note TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS votes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      feature_id INTEGER NOT NULL REFERENCES features(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL,
      UNIQUE(feature_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      feature_id INTEGER NOT NULL REFERENCES features(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id),
      content TEXT NOT NULL,
      mentions TEXT DEFAULT '[]',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_stories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      feature_id INTEGER NOT NULL REFERENCES features(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      story_text TEXT NOT NULL,
      acceptance_criteria TEXT NOT NULL,
      story_points INTEGER DEFAULT 3,
      status TEXT NOT NULL CHECK(status IN ('To Do', 'In Progress', 'Done')),
      generated_by_ai INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS feature_dependencies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      feature_id INTEGER NOT NULL REFERENCES features(id) ON DELETE CASCADE,
      depends_on_feature_id INTEGER NOT NULL REFERENCES features(id) ON DELETE CASCADE,
      dependency_type TEXT NOT NULL CHECK(dependency_type IN ('Blocks', 'RelatesTo'))
    );
  `);
}

function seedIfEmpty(helpers) {
  const countRow = helpers.queryOne('SELECT COUNT(*) AS cnt FROM users');
  if (countRow && countRow.cnt > 0) return;

  const pwHash = hashPassword('123456');

  // 1. Users (4 required personas/members)
  const users = [
    ['Sofia Martins', 'sofia@roadpulse.io', pwHash, 'ProductOwner', 'Product Management', '2026-09-21T09:00:00Z'],
    ['Diogo Almeida', 'diogo@clientcorp.pt', pwHash, 'Client', 'External Client', '2026-09-21T09:15:00Z'],
    ['Rafael Costa', 'rafael@roadpulse.io', pwHash, 'Developer', 'Core Platform', '2026-09-21T09:30:00Z'],
    ['Tiago Deusdado', 'tiago@roadpulse.io', pwHash, 'Developer', 'Mobile & Analytics', '2026-09-21T09:45:00Z'],
  ];
  for (const u of users) {
    helpers.run(
      'INSERT INTO users (name, email, password_hash, role, team_name, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      u
    );
  }

  // 2. Workspaces (2 required)
  const workspaces = [
    ['RoadPulse Core SaaS', 'Plataforma web principal para gestão de pedidos, backlog, roadmap e métricas.', '2026-09-21T10:00:00Z'],
    ['Mobile Companion App', 'Aplicação móvel iOS/Android para clientes e equipas acompanharem notificações e votações.', '2026-09-21T10:10:00Z'],
  ];
  for (const w of workspaces) {
    helpers.run('INSERT INTO workspaces (name, description, created_at) VALUES (?, ?, ?)', w);
  }

  // 3. Sprints (3 required)
  const sprints = [
    ['Sprint 1', 'Portal de submissão, autenticação e votação base', '2026-09-21', '2026-10-02', 'Completed'],
    ['Sprint 2', 'Versionamento, comentários com menções e matriz de priorização', '2026-10-05', '2026-10-16', 'Completed'],
    ['Sprint 3', 'Roadmap visual, dependências e motor de métricas', '2026-10-19', '2026-10-30', 'Active'],
  ];
  for (const s of sprints) {
    helpers.run(
      'INSERT INTO sprints (name, goal, start_date, end_date, status) VALUES (?, ?, ?, ?, ?)',
      s
    );
  }

  // 4. Releases (3 required)
  const releases = [
    ['v1.0.0', 'Foundation Release', 'MVP Portal & Voting', '2026-10-05', 'Released'],
    ['v1.2.0', 'AI & Collaboration Update', 'AI Prioritization & Stories', '2026-11-15', 'In Progress'],
    ['v2.0.0', 'Mobile & Enterprise Analytics', 'Mobile Companion Launch', '2026-12-11', 'Planned'],
  ];
  for (const r of releases) {
    helpers.run(
      'INSERT INTO releases (version_tag, title, milestone_name, target_date, status) VALUES (?, ?, ?, ?, ?)',
      r
    );
  }

  // 5. 12 Features across all statuses with realistic Lead Time & Cycle Time dates
  const features = [
    // 1 - Released (Lead: 12d, Cycle: 7d)
    [1, 2, 3, 1, 1, 'Autenticação SSO com Google e Microsoft', 'Permitir login empresarial via OAuth2/OIDC para equipas cliente.', 'Segurança', 'sso,auth,enterprise', 'Released', 9, 4, 88.5, 'Alto impacto empresarial com esforço moderado; forte procura de clientes B2B.', 2, '2026-09-22T10:00:00Z', '2026-09-24T11:00:00Z', '2026-09-27T09:00:00Z', '2026-10-04T16:00:00Z'],
    // 2 - Released (Lead: 10d, Cycle: 6d)
    [1, 2, 3, 1, 1, 'Pesquisa Full-Text e Filtros Combinados', 'Filtrar pedidos por estado, categoria, workspace e palavras-chave em tempo real.', 'UX / Portal', 'search,filters,ux', 'Released', 8, 3, 84.0, 'Essencial para evitar pedidos duplicados no portal público.', 1, '2026-09-23T14:00:00Z', '2026-09-25T10:00:00Z', '2026-09-27T11:00:00Z', '2026-10-03T15:00:00Z'],
    // 3 - Released (Lead: 14d, Cycle: 9d)
    [1, 1, 4, 1, 2, 'Histórico de Versionamento de Especificações', 'Guardar snapshot automático de cada alteração de título ou descrição com autor e nota.', 'Workflow', 'versioning,audit,history', 'Released', 8, 5, 79.0, 'Garante rastreabilidade completa exigida por equipas de produto.', 2, '2026-10-01T09:00:00Z', '2026-10-03T12:00:00Z', '2026-10-06T09:00:00Z', '2026-10-15T17:00:00Z'],
    // 4 - In Progress
    [1, 1, 3, 2, 3, 'Gerador IA de User Stories e Critérios', 'Converter pedidos aprovados em User Stories estruturadas no formato Como/Quero/Para.', 'IA & Automação', 'ai,user-stories,backlog', 'In Progress', 10, 6, 92.0, 'Reduz drasticamente o tempo de preparação de sprint pelo Product Owner.', 2, '2026-10-06T10:00:00Z', '2026-10-08T15:00:00Z', '2026-10-19T09:30:00Z', null],
    // 5 - In Progress
    [1, 2, 4, 2, 3, 'Gráfico de Dependências no Roadmap', 'Visualizar bloqueios (Blocks) e relações (RelatesTo) entre funcionalidades no roadmap.', 'Roadmap', 'roadmap,dependencies,gantt', 'In Progress', 9, 7, 81.5, 'Previne atrasos em cadeia entre releases críticas.', 1, '2026-10-08T11:30:00Z', '2026-10-11T10:00:00Z', '2026-10-20T10:00:00Z', null],
    // 6 - Planned
    [1, 1, 4, 2, 3, 'Exportação de Métricas para PDF e CSV', 'Permitir exportar relatórios executivos de Lead Time, Cycle Time e carga de sprint.', 'Analytics', 'export,pdf,metrics', 'Planned', 7, 3, 74.5, 'Boa relação impacto/esforço para apresentações de sprint review.', 1, '2026-10-12T09:00:00Z', '2026-10-15T14:00:00Z', null, null],
    // 7 - Planned
    [2, 2, 4, 3, null, 'Notificações Push no Mobile Companion', 'Alertar utilizadores no telemóvel quando um pedido votado muda para In Progress ou Released.', 'Mobile', 'push,notifications,mobile', 'Planned', 8, 5, 76.0, 'Aumenta retenção e visibilidade do roadmap para stakeholders externos.', 1, '2026-10-14T16:00:00Z', '2026-10-18T11:00:00Z', null, null],
    // 8 - Under Review
    [1, 2, null, 3, null, 'Integração Bidirecional com Jira', 'Sincronizar estado de User Stories e sprints automaticamente com quadros Jira.', 'Integrações', 'jira,sync,webhook', 'Under Review', 9, 8, 72.0, 'Muito pedido por equipas técnicas, mas requer esforço elevado de manutenção.', 1, '2026-10-20T10:00:00Z', null, null, null],
    // 9 - Under Review
    [2, 2, null, 3, null, 'Modo Offline na App Mobile', 'Permitir consultar o roadmap e redigir rascunhos de pedidos sem ligação à internet.', 'Mobile', 'offline,cache,mobile', 'Under Review', 6, 7, 54.0, 'Esforço técnico alto face à frequência de uso sem rede.', 1, '2026-10-22T15:20:00Z', null, null, null],
    // 10 - Submitted
    [1, 2, null, null, null, 'Widget Incorporável de Feedback', 'Script JS leve para incorporar o formulário de pedidos diretamente em portais de clientes.', 'Integrações', 'widget,embed,portal', 'Submitted', 8, 5, 68.0, 'Potencial elevado de adoção; aguarda triagem inicial.', 1, '2026-10-25T09:40:00Z', null, null, null],
    // 11 - Submitted
    [2, 4, null, null, null, 'Tema Escuro Automático no Mobile', 'Adaptar automaticamente a interface mobile às preferências de sistema iOS e Android.', 'UX / Portal', 'dark-mode,mobile,ui', 'Submitted', 5, 2, 62.5, 'Quick win de experiência de utilizador com baixo esforço.', 1, '2026-10-27T18:00:00Z', null, null, null],
    // 12 - Rejected
    [1, 2, null, null, null, 'Chat de Vídeo em Tempo Real nos Pedidos', 'Embutir chamadas WebRTC diretamente na secção de comentários de cada pedido.', 'Colaboração', 'webrtc,video,chat', 'Rejected', 3, 10, 18.0, 'Fora do âmbito do produto e custo de infraestrutura desproporcional.', 1, '2026-10-02T11:00:00Z', null, null, null],
  ];

  for (const f of features) {
    helpers.run(
      `INSERT INTO features (
        workspace_id, author_id, assignee_id, release_id, sprint_id,
        title, description, category, tags, status,
        impact_score, effort_score, ai_priority_score, ai_rationale,
        current_version, created_at, approved_at, started_at, released_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      f
    );
  }

  // 6. Feature Versions (v1 for all 12 + v2 for features 1, 3, 4)
  for (let i = 0; i < features.length; i++) {
    const f = features[i];
    const featureId = i + 1;
    helpers.run(
      'INSERT INTO feature_versions (feature_id, edited_by, version_number, title, description, change_note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [featureId, f[1], 1, f[5], f[6], 'Submissão inicial do pedido', f[15]]
    );
  }
  helpers.run(
    'INSERT INTO feature_versions (feature_id, edited_by, version_number, title, description, change_note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [1, 1, 2, 'Autenticação SSO com Google e Microsoft', 'Permitir login empresarial via OAuth2/OIDC para equipas cliente com mapeamento automático de perfis.', 'Adicionado detalhe de mapeamento de perfis RBAC', '2026-09-24T10:30:00Z']
  );
  helpers.run(
    'INSERT INTO feature_versions (feature_id, edited_by, version_number, title, description, change_note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [3, 1, 2, 'Histórico de Versionamento de Especificações', 'Guardar snapshot automático de cada alteração de título ou descrição com autor, data e nota de alteração.', 'Clarificada obrigatoriedade de nota de alteração', '2026-10-03T11:45:00Z']
  );
  helpers.run(
    'INSERT INTO feature_versions (feature_id, edited_by, version_number, title, description, change_note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [4, 1, 2, 'Gerador IA de User Stories e Critérios', 'Converter pedidos aprovados em User Stories estruturadas no formato Como/Quero/Para com critérios de aceitação testáveis.', 'Incluídos critérios de aceitação testáveis', '2026-10-08T14:50:00Z']
  );

  // 7. Votes
  const votes = [
    [1, 1, '2026-09-22T12:00:00Z'],
    [1, 2, '2026-09-22T12:05:00Z'],
    [1, 3, '2026-09-23T09:00:00Z'],
    [2, 2, '2026-09-23T15:00:00Z'],
    [2, 4, '2026-09-24T10:00:00Z'],
    [4, 1, '2026-10-06T11:00:00Z'],
    [4, 2, '2026-10-06T12:00:00Z'],
    [4, 3, '2026-10-07T09:00:00Z'],
    [4, 4, '2026-10-07T10:00:00Z'],
    [5, 1, '2026-10-09T09:00:00Z'],
    [5, 2, '2026-10-09T11:00:00Z'],
    [6, 2, '2026-10-13T10:00:00Z'],
    [7, 2, '2026-10-15T09:00:00Z'],
    [8, 2, '2026-10-20T12:00:00Z'],
    [8, 3, '2026-10-21T08:30:00Z'],
    [10, 2, '2026-10-25T10:00:00Z'],
  ];
  for (const v of votes) {
    helpers.run('INSERT INTO votes (feature_id, user_id, created_at) VALUES (?, ?, ?)', v);
  }

  // 8. Comments with @mentions
  const comments = [
    [4, 2, 'Isto vai poupar imenso tempo na preparação das nossas entregas. @Sofia conseguem priorizar para o Sprint 3?', '["Sofia"]', '2026-10-07T10:15:00Z'],
    [4, 1, 'Sim @Diogo! Já aprovámos e o @Rafael está a implementar o adaptador de IA esta semana.', '["Diogo","Rafael"]', '2026-10-08T15:10:00Z'],
    [5, 3, '@Tiago verifica se o endpoint de dependências já devolve o dependency_type corretamente.', '["Tiago"]', '2026-10-21T14:20:00Z'],
    [8, 1, '@Rafael qual seria a estimativa realista de esforço para sincronização bidirecional com Jira?', '["Rafael"]', '2026-10-21T16:00:00Z'],
  ];
  for (const c of comments) {
    helpers.run(
      'INSERT INTO comments (feature_id, user_id, content, mentions, created_at) VALUES (?, ?, ?, ?, ?)',
      c
    );
  }

  // 9. User Stories
  const stories = [
    [1, 'Login OAuth2 com fornecedores externos', 'Como Cliente empresarial, quero autenticar-me com a minha conta Google ou Microsoft, para aceder ao RoadPulse sem gerir nova password.', 'Redirecionamento OAuth2 funcional; criação automática de sessão JWT; fallback de erro claro.', 5, 'Done', 0],
    [2, 'Barra de pesquisa e filtros combinados', 'Como Utilizador, quero filtrar pedidos por estado, categoria e texto livre, para encontrar funcionalidades semelhantes rapidamente.', 'Resposta em <300ms; combinação de múltiplos filtros; estado vazio amigável.', 3, 'Done', 0],
    [4, 'Geração automática de User Stories', 'Como Product Owner, quero gerar User Stories a partir de um pedido aprovado, para acelerar o planeamento do sprint.', 'Gera 2 User Stories no formato Como/Quero/Para; grava acceptance_criteria; move estado para Planned.', 5, 'In Progress', 1],
    [5, 'Visualização de bloqueios no Roadmap', 'Como Product Owner, quero associar dependências Blocks e RelatesTo entre features, para identificar riscos de entrega.', 'Impede dependências circulares diretas; exibe badge de bloqueio na release.', 5, 'In Progress', 0],
    [6, 'Exportação de relatório de métricas', 'Como Product Owner, quero exportar o dashboard de métricas em CSV/PDF, para partilhar resultados nas reuniões de Sprint Review.', 'Inclui Lead Time, Cycle Time e taxa de aprovação; download imediato.', 3, 'To Do', 1],
  ];
  for (const st of stories) {
    helpers.run(
      'INSERT INTO user_stories (feature_id, title, story_text, acceptance_criteria, story_points, status, generated_by_ai) VALUES (?, ?, ?, ?, ?, ?, ?)',
      st
    );
  }

  // 10. Feature Dependencies
  const deps = [
    [5, 4, 'RelatesTo'],
    [7, 1, 'Blocks'],
    [8, 4, 'RelatesTo'],
  ];
  for (const d of deps) {
    helpers.run(
      'INSERT INTO feature_dependencies (feature_id, depends_on_feature_id, dependency_type) VALUES (?, ?, ?)',
      d
    );
  }
}

async function initDb(dbPath = DEFAULT_DB_PATH) {
  const SQL = await initSqlJs();
  const isMemory = dbPath === ':memory:';

  let db;
  if (!isMemory && fs.existsSync(dbPath)) {
    const fileBuffer = fs.readFileSync(dbPath);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }

  function persist() {
    if (isMemory) return;
    const data = db.export();
    fs.writeFileSync(dbPath, Buffer.from(data));
  }

  function queryAll(sql, params = []) {
    const stmt = db.prepare(sql);
    stmt.bind(params);
    const rows = [];
    while (stmt.step()) {
      rows.push(stmt.getAsObject());
    }
    stmt.free();
    return rows;
  }

  function queryOne(sql, params = []) {
    const rows = queryAll(sql, params);
    return rows.length > 0 ? rows[0] : null;
  }

  function run(sql, params = []) {
    const stmt = db.prepare(sql);
    stmt.bind(params);
    stmt.step();
    stmt.free();
    const lastIdRow = queryOne('SELECT last_insert_rowid() AS id');
    const changes = db.getRowsModified();
    return {
      lastInsertRowid: lastIdRow ? lastIdRow.id : 0,
      changes,
    };
  }

  const helpers = {
    db,
    queryAll,
    queryOne,
    run,
    persist,
    close: () => db.close(),
  };

  createSchema(db);
  seedIfEmpty(helpers);
  persist();

  return helpers;
}

module.exports = {
  initDb,
  hashPassword,
  verifyPassword,
  DEFAULT_DB_PATH,
};
