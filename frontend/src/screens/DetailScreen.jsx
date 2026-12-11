import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { StatusBadge } from '../components/StatusBadge';

function renderWithMentions(text) {
  const parts = String(text || '').split(/(@[A-Za-zÀ-ÿ0-9_]+)/g);
  return parts.map((part, idx) =>
    part.startsWith('@') ? (
      <span key={idx} className="mention-highlight">
        {part}
      </span>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}

export function DetailScreen({
  features,
  selectedFeatureId,
  onSelectFeatureId,
  currentUser,
  onRefreshList,
}) {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [changeNote, setChangeNote] = useState('');
  const [commentText, setCommentText] = useState('');
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const activeId = selectedFeatureId || features[0]?.id;

  async function loadDetail(id) {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const data = await api.getFeatureDetail(id);
      setDetail(data);
      setEditTitle(data.title);
      setEditDesc(data.description);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (activeId) {
      loadDetail(activeId);
    }
  }, [activeId]);

  async function handleSaveVersion(e) {
    e.preventDefault();
    if (!detail) return;
    setFeedback('');
    setError('');
    try {
      await api.updateFeature(detail.id, {
        title: editTitle,
        description: editDesc,
        change_note: changeNote || 'Atualização de especificação',
        edited_by: currentUser?.id || 1,
      });
      setChangeNote('');
      setFeedback('Pedido atualizado e histórico de versões registado!');
      await loadDetail(detail.id);
      await onRefreshList();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleAddComment(e) {
    e.preventDefault();
    if (!detail || !commentText.trim()) return;
    setError('');
    try {
      await api.addComment(detail.id, {
        user_id: currentUser?.id || 2,
        content: commentText,
      });
      setCommentText('');
      await loadDetail(detail.id);
      await onRefreshList();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Detalhe, Versionamento &amp; Discussão</h1>
          <p className="page-subtitle">
            Edite especificações com snapshot automático de versão, comente com @menções e consulte dependências.
          </p>
        </div>

        <select
          className="select"
          style={{ maxWidth: '360px' }}
          value={activeId || ''}
          onChange={(e) => onSelectFeatureId(Number(e.target.value))}
        >
          {features.map((f) => (
            <option key={f.id} value={f.id}>
              #{f.id} — {f.title} (v{f.current_version})
            </option>
          ))}
        </select>
      </div>

      {error && <div className="alert-error">{error}</div>}
      {feedback && <div className="alert-success">{feedback}</div>}

      {loading || !detail ? (
        <div className="card">A carregar detalhes...</div>
      ) : (
        <div className="grid-2">
          {/* Left: Edit & Version History */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                <h2 style={{ fontSize: '1.1rem' }}>Edição &amp; Versionamento</h2>
                <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center' }}>
                  <span className="tag-chip">Versão atual: v{detail.current_version}</span>
                  <StatusBadge status={detail.status} />
                </div>
              </div>

              <form onSubmit={handleSaveVersion}>
                <div className="form-group">
                  <label className="form-label">Título</label>
                  <input
                    className="input"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Descrição</label>
                  <textarea
                    className="textarea"
                    rows={4}
                    value={editDesc}
                    onChange={(e) => setEditDesc(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Nota de Alteração (para o histórico)</label>
                  <input
                    className="input"
                    value={changeNote}
                    onChange={(e) => setChangeNote(e.target.value)}
                    placeholder="Ex: Clarificados critérios de segurança OAuth2"
                  />
                </div>
                <button type="submit" className="btn btn-primary">
                  Guardar Nova Versão
                </button>
              </form>
            </div>

            <div className="card">
              <h3 style={{ fontSize: '1rem', marginBottom: '0.35rem' }}>
                Histórico de Versões ({detail.versions?.length || 0})
              </h3>
              <div className="timeline">
                {(detail.versions || []).map((v) => (
                  <div key={v.id} className="timeline-item">
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                      <strong>
                        v{v.version_number} — {v.editor_name || 'Sistema'}
                      </strong>
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {new Date(v.created_at).toLocaleString('pt-PT')}
                      </span>
                    </div>
                    <div style={{ fontWeight: 600, marginTop: '0.2rem' }}>{v.title}</div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.84rem' }}>{v.description}</div>
                    {v.change_note && (
                      <div style={{ fontSize: '0.8rem', color: 'var(--primary)', marginTop: '0.2rem' }}>
                        Nota: {v.change_note}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Comments, Dependencies, User Stories */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
            <div className="card">
              <h2 style={{ fontSize: '1.1rem', marginBottom: '0.75rem' }}>
                Colaboração &amp; Discussão ({detail.comments?.length || 0})
              </h2>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', marginBottom: '1rem' }}>
                {(detail.comments || []).length === 0 ? (
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                    Ainda sem comentários. Use @Sofia ou @Rafael para mencionar colegas.
                  </p>
                ) : (
                  detail.comments.map((c) => (
                    <div
                      key={c.id}
                      style={{
                        padding: '0.7rem',
                        borderRadius: '8px',
                        background: 'var(--surface-alt)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '0.25rem' }}>
                        <strong>
                          {c.author_name} <span className="role-chip">{c.author_role}</span>
                        </strong>
                        <span style={{ color: 'var(--text-muted)' }}>
                          {new Date(c.created_at).toLocaleString('pt-PT')}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.9rem' }}>{renderWithMentions(c.content)}</div>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handleAddComment}>
                <div className="form-group">
                  <label className="form-label">Novo comentário (suporta @menções como @Sofia, @Rafael)</label>
                  <textarea
                    className="textarea"
                    rows={2}
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="Escreva um comentário..."
                    required
                  />
                </div>
                <button type="submit" className="btn btn-primary btn-sm">
                  Publicar Comentário
                </button>
              </form>
            </div>

            <div className="card">
              <h3 style={{ fontSize: '1rem', marginBottom: '0.5rem' }}>
                Dependências ({detail.dependencies?.length || 0})
              </h3>
              {(detail.dependencies || []).length === 0 ? (
                <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>Sem dependências registadas.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                  {detail.dependencies.map((d) => (
                    <div
                      key={d.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '0.5rem 0.65rem',
                        background: 'var(--surface-alt)',
                        borderRadius: '8px',
                        fontSize: '0.86rem',
                      }}
                    >
                      <span>
                        <strong>{d.dependency_type}</strong> → #{d.depends_on_feature_id} {d.depends_on_title}
                      </span>
                      <StatusBadge status={d.depends_on_status} />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="card">
              <h3 style={{ fontSize: '1rem', marginBottom: '0.5rem' }}>
                User Stories Associadas ({detail.user_stories?.length || 0})
              </h3>
              {(detail.user_stories || []).length === 0 ? (
                <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                  Nenhuma User Story gerada ainda para este pedido.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                  {detail.user_stories.map((st) => (
                    <div
                      key={st.id}
                      style={{
                        padding: '0.65rem',
                        border: '1px solid var(--border)',
                        borderRadius: '8px',
                        fontSize: '0.85rem',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                        <strong>{st.title}</strong>
                        <span className="tag-chip">
                          {st.story_points} pts {st.generated_by_ai ? '· ✨ IA' : ''}
                        </span>
                      </div>
                      <p>{st.story_text}</p>
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '0.25rem' }}>
                        Critérios: {st.acceptance_criteria}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
