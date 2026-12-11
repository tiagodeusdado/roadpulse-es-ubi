import React, { useEffect, useState } from 'react';
import { api } from '../api';

export function MetricsScreen() {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getMetrics()
      .then((data) => setMetrics(data))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !metrics) {
    return <div className="card">A carregar métricas de engenharia...</div>;
  }

  const totalDecisions = metrics.approvedCount + metrics.rejectedCount || 1;
  const approvedPct = Math.round((metrics.approvedCount / totalDecisions) * 100);
  const rejectedPct = 100 - approvedPct;
  const maxReleaseTotal = Math.max(
    1,
    ...(metrics.featuresPerRelease || []).map((r) => r.total_features || 0)
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard de Métricas de Engenharia</h1>
          <p className="page-subtitle">
            Indicadores de eficiência do ciclo de vida: pedidos submetidos, Lead/Cycle Time, entregas por release e carga da equipa.
          </p>
        </div>
      </div>

      {/* KPIs */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Total Submetidos</div>
          <div className="kpi-value">{metrics.totalSubmitted}</div>
          <div className="kpi-sub">{metrics.inProgressCount} em progresso</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Lead Time Médio</div>
          <div className="kpi-value">{metrics.avgLeadTimeDays}d</div>
          <div className="kpi-sub">Da submissão à release</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Cycle Time Médio</div>
          <div className="kpi-value">{metrics.avgCycleTimeDays}d</div>
          <div className="kpi-sub">Do início de dev à release</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Progresso do Roadmap</div>
          <div className="kpi-value">{metrics.roadmapProgress?.completionPercentage ?? 0}%</div>
          <div className="kpi-sub">
            {metrics.releasedCount} de {metrics.roadmapProgress?.activeFeatures ?? 0} features ativas lançadas
          </div>
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: '1.25rem' }}>
        {/* Approved vs Rejected */}
        <div className="card">
          <h3 style={{ fontSize: '1rem', marginBottom: '0.75rem' }}>Aprovados vs. Rejeitados</h3>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem', marginBottom: '0.45rem' }}>
            <span style={{ color: '#047857', fontWeight: 600 }}>
              ✅ Aprovados: {metrics.approvedCount} ({approvedPct}%)
            </span>
            <span style={{ color: '#b91c1c', fontWeight: 600 }}>
              ❌ Rejeitados: {metrics.rejectedCount} ({rejectedPct}%)
            </span>
          </div>
          <div
            style={{
              display: 'flex',
              height: '18px',
              borderRadius: '999px',
              overflow: 'hidden',
              background: 'var(--surface-alt)',
            }}
          >
            <div style={{ width: `${approvedPct}%`, background: 'var(--success)' }} />
            <div style={{ width: `${rejectedPct}%`, background: 'var(--danger)' }} />
          </div>

          <h4 style={{ fontSize: '0.9rem', marginTop: '1.15rem', marginBottom: '0.5rem' }}>
            Distribuição por Estado
          </h4>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem' }}>
            {Object.entries(metrics.roadmapProgress?.byStatus || {}).map(([st, cnt]) => (
              <div
                key={st}
                style={{
                  padding: '0.5rem',
                  borderRadius: '8px',
                  background: 'var(--surface-alt)',
                  fontSize: '0.8rem',
                }}
              >
                <div style={{ color: 'var(--text-muted)' }}>{st}</div>
                <strong style={{ fontSize: '1.05rem' }}>{cnt}</strong>
              </div>
            ))}
          </div>
        </div>

        {/* Features per Release Bar Chart */}
        <div className="card">
          <h3 style={{ fontSize: '1rem', marginBottom: '0.75rem' }}>Funcionalidades por Release</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            {(metrics.featuresPerRelease || []).map((rel) => {
              const widthPct = Math.round(((rel.total_features || 0) / maxReleaseTotal) * 100);
              return (
                <div key={rel.release_id}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '0.25rem' }}>
                    <strong>{rel.version_tag} — {rel.title}</strong>
                    <span>
                      {rel.released_features}/{rel.total_features} lançadas ({rel.completion_rate}%)
                    </span>
                  </div>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${widthPct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Team Workload */}
      <div className="card">
        <h3 style={{ fontSize: '1rem', marginBottom: '0.75rem' }}>Carga Atual da Equipa</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '0.85rem' }}>
          {(metrics.teamWorkload || []).map((member) => (
            <div
              key={member.user_id}
              style={{
                padding: '0.85rem',
                borderRadius: '8px',
                background: 'var(--surface-alt)',
                border: '1px solid var(--border)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong>{member.name}</strong>
                <span className="role-chip">{member.role}</span>
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                Equipa: {member.team_name}
              </div>
              <div style={{ display: 'flex', gap: '1rem', marginTop: '0.55rem', fontSize: '0.85rem' }}>
                <span>📦 Total: <strong>{member.assigned_features}</strong></span>
                <span>🔥 Ativas: <strong>{member.active_features}</strong></span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
