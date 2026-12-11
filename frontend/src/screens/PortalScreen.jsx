import React, { useState } from 'react';
import { api } from '../api';
import { FEATURE_CATEGORIES, FEATURE_STATUSES, StatusBadge } from '../components/StatusBadge';

export function PortalScreen({
  features,
  activeWorkspaceId,
  workspaces,
  currentUser,
  onRefresh,
  onOpenDetail,
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [showNewModal, setShowNewModal] = useState(false);

  // New feature form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('UX / Portal');
  const [tags, setTags] = useState('');
  const [workspaceId, setWorkspaceId] = useState(activeWorkspaceId || '1');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const filtered = features.filter((f) => {
    if (statusFilter && f.status !== statusFilter) return false;
    if (categoryFilter && f.category !== categoryFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const hay = `${f.title} ${f.description} ${f.tags || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  async function handleVote(featureId) {
    try {
      await api.toggleVote(featureId, currentUser?.id || 2);
      await onRefresh();
    } catch (err) {
      alert(err.message);
    }
  }

  async function handleCreate(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await api.createFeature({
        workspace_id: Number(workspaceId || activeWorkspaceId || 1),
        author_id: currentUser?.id || 2,
        title,
        description,
        category,
        tags,
      });
      setTitle('');
      setDescription('');
      setTags('');
      setShowNewModal(false);
      await onRefresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Portal de Pedidos &amp; Votação</h1>
          <p className="page-subtitle">
            Submeta novas ideias, pesquise pedidos existentes para evitar duplicados e vote nas prioridades.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setWorkspaceId(activeWorkspaceId || String(workspaces[0]?.id || 1));
            setShowNewModal(true);
          }}
        >
          + Novo Pedido de Funcionalidade
        </button>
      </div>

      <div className="filters-bar">
        <input
          className="input"
          placeholder="Pesquisar por título, descrição ou tags..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">Todos os Estados</option>
          {FEATURE_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
        <select
          className="select"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
        >
          <option value="">Todas as Categorias</option>
          {FEATURE_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="card">
          <p style={{ color: 'var(--text-muted)' }}>
            Nenhum pedido encontrado com os filtros atuais.
          </p>
        </div>
      ) : (
        <div className="feature-list">
          {filtered.map((f) => {
            const hasVoted = (f.voted_by || []).includes(currentUser?.id);
            const tagList = (f.tags || '')
              .split(',')
              .map((t) => t.trim())
              .filter(Boolean);

            return (
              <div key={f.id} className="card feature-card">
                <button
                  type="button"
                  className={`vote-box ${hasVoted ? 'voted' : ''}`}
                  onClick={() => handleVote(f.id)}
                  title={hasVoted ? 'Remover voto' : 'Votar neste pedido'}
                >
                  <span>▲</span>
                  <span>{f.votes_count ?? 0}</span>
                </button>

                <div className="feature-card-body">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
                    <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>{f.title}</h3>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
                      <span className="tag-chip">v{f.current_version}</span>
                      <StatusBadge status={f.status} />
                    </div>
                  </div>

                  <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '0.35rem' }}>
                    {f.description}
                  </p>

                  <div className="feature-meta">
                    <span>📁 {f.category}</span>
                    {f.workspace_name && <span>🏢 {f.workspace_name}</span>}
                    <span>👤 {f.author_name || 'Utilizador'}</span>
                    <span>💬 {f.comments_count ?? 0} comentários</span>
                    {tagList.map((tag) => (
                      <span key={tag} className="tag-chip">
                        #{tag}
                      </span>
                    ))}
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ marginLeft: 'auto' }}
                      onClick={() => onOpenDetail(f.id)}
                    >
                      Ver Detalhe &amp; Versões →
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showNewModal && (
        <div className="modal-backdrop" onClick={() => setShowNewModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ marginBottom: '0.9rem' }}>Submeter Pedido de Funcionalidade</h2>
            {error && <div className="alert-error">{error}</div>}
            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label className="form-label">Workspace</label>
                <select
                  className="select"
                  value={workspaceId}
                  onChange={(e) => setWorkspaceId(e.target.value)}
                >
                  {workspaces.map((ws) => (
                    <option key={ws.id} value={String(ws.id)}>
                      {ws.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Título</label>
                <input
                  className="input"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex: Exportação semanal automática por email"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Descrição</label>
                <textarea
                  className="textarea"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Descreva o problema e o valor esperado..."
                  required
                />
              </div>
              <div className="grid-2" style={{ gap: '0.75rem' }}>
                <div className="form-group">
                  <label className="form-label">Categoria</label>
                  <select
                    className="select"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    {FEATURE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Tags (separadas por vírgula)</label>
                  <input
                    className="input"
                    value={tags}
                    onChange={(e) => setTags(e.target.value)}
                    placeholder="export,email,automation"
                  />
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowNewModal(false)}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'A guardar...' : 'Submeter Pedido (v1)'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
