import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { StatusBadge } from '../components/StatusBadge';

export function ReleasesScreen({ features, onRefresh }) {
  const [releases, setReleases] = useState([]);
  const [versionTag, setVersionTag] = useState('');
  const [title, setTitle] = useState('');
  const [milestoneName, setMilestoneName] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [status, setStatus] = useState('Planned');
  const [busy, setBusy] = useState(false);

  async function loadReleases() {
    try {
      const data = await api.getReleases();
      setReleases(data);
    } catch (err) {
      console.error(err);
    }
  }

  useEffect(() => {
    loadReleases();
  }, [features]);

  async function handleCreateRelease(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await api.createRelease({
        version_tag: versionTag,
        title,
        milestone_name: milestoneName,
        target_date: targetDate || null,
        status,
      });
      setVersionTag('');
      setTitle('');
      setMilestoneName('');
      setTargetDate('');
      await loadReleases();
    } catch (err) {
      alert(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleAssignRelease(featureId, releaseId) {
    try {
      await api.updateFeature(featureId, { release_id: releaseId ? Number(releaseId) : null });
      await onRefresh();
    } catch (err) {
      alert(err.message);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Gestão de Releases &amp; Milestones</h1>
          <p className="page-subtitle">
            Agrupe funcionalidades em versões, defina datas alvo e acompanhe a percentagem de conclusão.
          </p>
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: '1.25rem', alignItems: 'start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {releases.map((rel) => {
            const relFeatures = features.filter((f) => f.release_id === rel.id);
            return (
              <div key={rel.id} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <span className="tag-chip" style={{ marginRight: '0.5rem' }}>{rel.version_tag}</span>
                    <strong style={{ fontSize: '1.05rem' }}>{rel.title}</strong>
                  </div>
                  <span className="role-chip">{rel.status}</span>
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
                  🏁 Milestone: {rel.milestone_name || '—'} · 🎯 Data Alvo: {rel.target_date || '—'}
                </div>

                <div style={{ marginTop: '0.65rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '0.25rem' }}>
                    <span>Conclusão ({rel.released_features}/{rel.total_features} lançadas)</span>
                    <strong>{rel.completion_rate}%</strong>
                  </div>
                  <div className="progress-track">
                    <div
                      className="progress-fill progress-fill-success"
                      style={{ width: `${rel.completion_rate}%` }}
                    />
                  </div>
                </div>

                {relFeatures.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: '0.75rem' }}>
                    {relFeatures.map((f) => (
                      <span key={f.id} className="tag-chip">
                        #{f.id} {f.title} ({f.status})
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="card">
          <h3 style={{ fontSize: '1rem', marginBottom: '0.75rem' }}>Criar Nova Release</h3>
          <form onSubmit={handleCreateRelease}>
            <div className="grid-2" style={{ gap: '0.65rem' }}>
              <div className="form-group">
                <label className="form-label">Versão (Tag)</label>
                <input
                  className="input"
                  value={versionTag}
                  onChange={(e) => setVersionTag(e.target.value)}
                  placeholder="Ex: v2.1.0"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Estado</label>
                <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
                  <option value="Planned">Planned</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Released">Released</option>
                </select>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Título da Release</label>
              <input
                className="input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Enterprise Reporting Pack"
                required
              />
            </div>
            <div className="grid-2" style={{ gap: '0.65rem' }}>
              <div className="form-group">
                <label className="form-label">Milestone</label>
                <input
                  className="input"
                  value={milestoneName}
                  onChange={(e) => setMilestoneName(e.target.value)}
                  placeholder="Ex: Q1 Delivery"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Data Alvo</label>
                <input
                  type="date"
                  className="input"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                />
              </div>
            </div>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              + Criar Release
            </button>
          </form>
        </div>
      </div>

      {/* Associate features to releases */}
      <div className="card table-wrap">
        <h3 style={{ fontSize: '1rem', marginBottom: '0.75rem' }}>Associar Funcionalidades a Releases</h3>
        <table className="data-table">
          <thead>
            <tr>
              <th>Funcionalidade</th>
              <th>Estado</th>
              <th>Release Atual</th>
            </tr>
          </thead>
          <tbody>
            {features.filter((f) => f.status !== 'Rejected').map((f) => (
              <tr key={f.id}>
                <td><strong>#{f.id} {f.title}</strong></td>
                <td><StatusBadge status={f.status} /></td>
                <td>
                  <select
                    className="select"
                    style={{ maxWidth: '280px' }}
                    value={f.release_id ? String(f.release_id) : ''}
                    onChange={(e) => handleAssignRelease(f.id, e.target.value)}
                  >
                    <option value="">Sem Release</option>
                    {releases.map((rel) => (
                      <option key={rel.id} value={String(rel.id)}>
                        {rel.version_tag} — {rel.title}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
