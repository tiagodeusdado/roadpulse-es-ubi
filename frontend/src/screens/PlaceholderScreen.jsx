import React from 'react';

export function PlaceholderScreen({ number, title, description }) {
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            Ecrã {number} — {title}
          </h1>
          <p className="page-subtitle">{description}</p>
        </div>
      </div>

      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
          <span className="role-chip">Em construção — Próximo passo</span>
        </div>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem' }}>
          Este módulo já está integrado na navegação principal do RoadPulse e ligado à API REST (`/api/sprints`, `/api/releases`, `/api/dependencies`, `/api/metrics`). Será preenchido na etapa seguinte.
        </p>
      </div>
    </div>
  );
}
