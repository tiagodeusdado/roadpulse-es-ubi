import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { StatusBadge } from '../components/StatusBadge';

export function RoadmapScreen({ features, onOpenDetail }) {
  const [releases, setReleases] = useState([]);
  const [dependencies, setDependencies] = useState([]);
  const [featureId, setFeatureId] = useState('');
  const [dependsOnId, setDependsOnId] = useState('');
  const [depType, setDepType] = useState('Blocks');
  const [error, setError] = useState('');

  async function loadRoadmap() {
    try {
      const [relList, depList] = await Promise.all([api.getReleases(), api.getDependencies()]);
      setReleases(relList);
      setDependencies(depList);
    } catch (err) {
      console.error(err);
    }
  }

  useEffect(() => {
    loadRoadmap();
  }, []);

  async function handleCreateDep(e) {
    e.preventDefault();
    setError('');
    try {
      await api.createDependency({
        feature_id: Number(featureId),
        depends_on_feature_id: Number(dependsOnId),
        dependency_type: depType,
      });
      setFeatureId('');
      setDependsOnId('');
      await loadRoadmap();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Product Roadmap Visual &amp; Dependências</h1>
          <p className="page-subtitle">
            Visualize as fases de entrega por Release/Milestone e mapeie bloqueios entre funcionalidades.
          </p>
        </div>
      </div>

      {/* Visual Roadmap Columns by Release */}
      <div className="roadmap-columns">
        {releases.map((rel) => {
          const relFeatures = features.filter((f) => f.release_id === rel.id && f.status !== 'Rejected');
          return (
            <div key={rel.id} className="roadmap-col">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong>{rel.version_tag} — {rel.title}</strong>
                <span className="role-chip">{rel.status}</span>
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                🏁 {rel.milestone_name || 'Milestone'} · 🎯 {rel.target_date || 'Sem data'}
              </div>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: '0.2rem' }}>
                  <span>Progresso</span>
                  <strong>{rel.completion_rate ?? 0}%</strong>
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill progress-fill-success"
                    style={{ width: `${rel.completion_rate ?? 0}%` }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.35rem' }}>
                {relFeatures.length === 0 ? (
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Sem funcionalidades associadas.</p>
                ) : (
                  relFeatures.map((f) => (
                    <div
                      key={f.id}
                      className="roadmap-item"
                      style={{ cursor: 'pointer' }}
                      onClick={() => onOpenDetail(f.id)}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.4rem' }}>
                        <strong style={{ fontSize: '0.85rem' }}>{f.title}</strong>
                        <StatusBadge status={f.status} />
                      </div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                        {f.category} · IA: {f.ai_priority_score ?? 0}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Dependencies Management */}
      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <h3 style={{ fontSize: '1rem', marginBottom: '0.75rem' }}>
            Dependências entre Funcionalidades ({dependencies.length})
          </h3>
          {dependencies.length === 0 ? (
            <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>Sem dependências registadas.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
              {dependencies.map((d) => {
                const isBlocked = d.dependency_type === 'Blocks' && d.depends_on_status !== 'Released';
                return (
                  <div
                    key={d.id}
                    style={{
                      padding: '0.65rem 0.75rem',
                      borderRadius: '8px',
                      background: 'var(--surface-alt)',
                      border: '1px solid var(--border)',
                      fontSize: '0.86rem',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                      <span>
                        <strong>#{d.feature_id} {d.feature_title}</strong>
                      </span>
                      <span
                        className="status-badge"
                        style={{
                          background: isBlocked ? 'var(--danger-soft)' : 'var(--success-soft)',
                          color: isBlocked ? '#b91c1c' : '#047857',
                        }}
                      >
                        {isBlocked ? '🔒 Bloqueado' : '✅ Desbloqueado'}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                      <strong>[{d.dependency_type}]</strong> → #{d.depends_on_feature_id} {d.depends_on_title} ({d.depends_on_status})
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="card">
          <h3 style={{ fontSize: '1rem', marginBottom: '0.75rem' }}>Criar Nova Dependência</h3>
          {error && <div className="alert-error">{error}</div>}
          <form onSubmit={handleCreateDep}>
            <div className="form-group">
              <label className="form-label">Funcionalidade Dependente</label>
              <select
                className="select"
                value={featureId}
                onChange={(e) => setFeatureId(e.target.value)}
                required
              >
                <option value="">Selecionar funcionalidade...</option>
                {features.map((f) => (
                  <option key={f.id} value={f.id}>#{f.id} — {f.title}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Tipo de Dependência</label>
              <select className="select" value={depType} onChange={(e) => setDepType(e.target.value)}>
                <option value="Blocks">Blocks (Bloqueia entrega)</option>
                <option value="RelatesTo">RelatesTo (Relacionado)</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Depende de</label>
              <select
                className="select"
                value={dependsOnId}
                onChange={(e) => setDependsOnId(e.target.value)}
                required
              >
                <option value="">Selecionar funcionalidade alvo...</option>
                {features.map((f) => (
                  <option key={f.id} value={f.id}>#{f.id} — {f.title}</option>
                ))}
              </select>
            </div>
            <button type="submit" className="btn btn-primary">+ Adicionar Dependência</button>
          </form>
        </div>
      </div>
    </div>
  );
}
