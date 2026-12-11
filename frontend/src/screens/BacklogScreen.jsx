import React, { useState } from 'react';
import { api } from '../api';
import { FEATURE_STATUSES, StatusBadge } from '../components/StatusBadge';

export function BacklogScreen({ features, onRefresh }) {
  const [statusFilter, setStatusFilter] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [storiesByFeature, setStoriesByFeature] = useState({});
  const [editingTagsId, setEditingTagsId] = useState(null);
  const [tagsDraft, setTagsDraft] = useState('');
  const [busyId, setBusyId] = useState(null);

  const filtered = features.filter((f) => {
    if (statusFilter && f.status !== statusFilter) return false;
    return true;
  });

  async function handleStatusChange(featureId, newStatus) {
    setBusyId(featureId);
    try {
      await api.updateFeature(featureId, { status: newStatus });
      await onRefresh();
    } catch (err) {
      alert(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleSaveTags(featureId) {
    setBusyId(featureId);
    try {
      await api.updateFeature(featureId, { tags: tagsDraft });
      setEditingTagsId(null);
      await onRefresh();
    } catch (err) {
      alert(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function toggleExpand(featureId) {
    if (expandedId === featureId) {
      setExpandedId(null);
      return;
    }
    setExpandedId(featureId);
    try {
      const detail = await api.getFeatureDetail(featureId);
      setStoriesByFeature((prev) => ({
        ...prev,
        [featureId]: detail.user_stories || [],
      }));
    } catch (err) {
      alert(err.message);
    }
  }

  async function handleGenerateStories(featureId) {
    setBusyId(featureId);
    try {
      const res = await api.generateStories(featureId);
      setStoriesByFeature((prev) => ({
        ...prev,
        [featureId]: [...(prev[featureId] || []), ...(res.user_stories || [])],
      }));
      await onRefresh();
    } catch (err) {
      alert(err.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Product Backlog &amp; User Stories</h1>
          <p className="page-subtitle">
            Faça a gestão inline de estados e tags do backlog, e expanda cada pedido para consultar ou gerar User Stories.
          </p>
        </div>

        <select
          className="select"
          style={{ maxWidth: '220px' }}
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
      </div>

      <div className="card table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Funcionalidade</th>
              <th>Prioridade IA</th>
              <th>Estado (Inline)</th>
              <th>Tags (Inline)</th>
              <th>User Stories</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((f) => {
              const isExpanded = expandedId === f.id;
              const stories = storiesByFeature[f.id] || [];

              return (
                <React.Fragment key={f.id}>
                  <tr>
                    <td>#{f.id}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{f.title}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {f.category} · ▲ {f.votes_count} votos · v{f.current_version}
                      </div>
                    </td>
                    <td>
                      <strong>{f.ai_priority_score ?? 0}</strong>/100
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                        <StatusBadge status={f.status} />
                        <select
                          className="select"
                          style={{ padding: '0.28rem 0.45rem', fontSize: '0.8rem' }}
                          value={f.status}
                          disabled={busyId === f.id}
                          onChange={(e) => handleStatusChange(f.id, e.target.value)}
                        >
                          {FEATURE_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>
                    </td>
                    <td>
                      {editingTagsId === f.id ? (
                        <div style={{ display: 'flex', gap: '0.35rem' }}>
                          <input
                            className="input"
                            style={{ padding: '0.28rem 0.45rem', fontSize: '0.8rem' }}
                            value={tagsDraft}
                            onChange={(e) => setTagsDraft(e.target.value)}
                          />
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => handleSaveTags(f.id)}
                          >
                            OK
                          </button>
                        </div>
                      ) : (
                        <div
                          style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', cursor: 'pointer' }}
                          title="Clique para editar tags"
                          onClick={() => {
                            setEditingTagsId(f.id);
                            setTagsDraft(f.tags || '');
                          }}
                        >
                          {(f.tags || '')
                            .split(',')
                            .map((t) => t.trim())
                            .filter(Boolean)
                            .map((tag) => (
                              <span key={tag} className="tag-chip">
                                #{tag}
                              </span>
                            ))}
                          <span style={{ fontSize: '0.75rem', color: 'var(--primary)' }}>✏️</span>
                        </div>
                      )}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => toggleExpand(f.id)}
                      >
                        {isExpanded ? 'Ocultar' : `Ver Stories (${f.stories_count ?? 0})`}
                      </button>
                    </td>
                  </tr>

                  {isExpanded && (
                    <tr>
                      <td colSpan={6} style={{ background: 'var(--surface-alt)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
                          <strong>User Stories de #{f.id} — {f.title}</strong>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={busyId === f.id}
                            onClick={() => handleGenerateStories(f.id)}
                          >
                            ✨ Gerar User Stories IA
                          </button>
                        </div>

                        {stories.length === 0 ? (
                          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                            Sem User Stories associadas. Clique em "Gerar User Stories IA" para criar automaticamente.
                          </p>
                        ) : (
                          <div style={{ display: 'grid', gap: '0.6rem' }}>
                            {stories.map((st) => (
                              <div
                                key={st.id}
                                style={{
                                  background: 'var(--surface)',
                                  border: '1px solid var(--border)',
                                  borderRadius: '8px',
                                  padding: '0.7rem',
                                }}
                              >
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                  <strong>{st.title}</strong>
                                  <div style={{ display: 'flex', gap: '0.4rem' }}>
                                    {st.generated_by_ai ? (
                                      <span className="role-chip">✨ Gerado por IA</span>
                                    ) : null}
                                    <span className="tag-chip">{st.story_points} pts</span>
                                    <span className="tag-chip">{st.status}</span>
                                  </div>
                                </div>
                                <p style={{ fontSize: '0.88rem', marginTop: '0.3rem' }}>{st.story_text}</p>
                                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                                  <strong>Critérios de Aceitação:</strong> {st.acceptance_criteria}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
