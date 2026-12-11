import React, { useState } from 'react';
import { DEMO_ACCOUNTS } from './AuthModal';

export const SCREENS = [
  { id: 'portal', num: 1, label: 'Portal de Pedidos & Votação', group: 'Descoberta' },
  { id: 'detail', num: 2, label: 'Detalhe, Versionamento & Discussão', group: 'Descoberta' },
  { id: 'matrix', num: 3, label: 'Matriz de Priorização & IA', group: 'Priorização' },
  { id: 'backlog', num: 4, label: 'Product Backlog & User Stories', group: 'Priorização' },
  { id: 'sprints', num: 5, label: 'Planeamento de Sprints & Carga', group: 'Execução' },
  { id: 'roadmap', num: 6, label: 'Product Roadmap Visual', group: 'Execução' },
  { id: 'releases', num: 7, label: 'Gestão de Releases', group: 'Entrega' },
  { id: 'metrics', num: 8, label: 'Dashboard de Métricas', group: 'Entrega' },
];

export function Layout({
  activeScreen,
  onSelectScreen,
  workspaces,
  activeWorkspaceId,
  onChangeWorkspace,
  notifications,
  currentUser,
  onQuickSwitchUser,
  onOpenAuth,
  onSelectFeatureFromNotification,
  children,
}) {
  const [notifOpen, setNotifOpen] = useState(false);

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-left">
          <div className="brand">
            <div className="brand-icon">RP</div>
            <span>RoadPulse</span>
          </div>

          <select
            className="workspace-select"
            aria-label="Workspace ativo"
            value={activeWorkspaceId}
            onChange={(e) => onChangeWorkspace(e.target.value)}
          >
            <option value="">Todos os Workspaces</option>
            {workspaces.map((ws) => (
              <option key={ws.id} value={String(ws.id)}>
                {ws.name}
              </option>
            ))}
          </select>
        </div>

        <div className="topbar-right">
          <div className="demo-switch-group" title="Alternar perfil demo rapidamente">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                className={`demo-btn ${currentUser?.email === acc.email ? 'active' : ''}`}
                onClick={() => onQuickSwitchUser(acc.email)}
              >
                {acc.label}
              </button>
            ))}
          </div>

          <div style={{ position: 'relative' }}>
            <button
              type="button"
              className="icon-btn"
              aria-label="Notificações"
              onClick={() => setNotifOpen((o) => !o)}
            >
              🔔
              {notifications.length > 0 && <span className="badge-dot">{notifications.length}</span>}
            </button>

            {notifOpen && (
              <div className="popover">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
                  <strong style={{ fontSize: '0.9rem' }}>Atividade Recente</strong>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setNotifOpen(false)}
                  >
                    Fechar
                  </button>
                </div>
                {notifications.length === 0 ? (
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Sem notificações recentes.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                    {notifications.map((n) => (
                      <div
                        key={n.id}
                        style={{
                          padding: '0.5rem',
                          borderRadius: '8px',
                          background: 'var(--surface-alt)',
                          fontSize: '0.8rem',
                          cursor: 'pointer',
                        }}
                        onClick={() => {
                          setNotifOpen(false);
                          onSelectFeatureFromNotification(n.feature_id);
                        }}
                      >
                        <div style={{ fontWeight: 600 }}>
                          {n.actor_name} · <span style={{ color: 'var(--primary)' }}>{n.feature_title}</span>
                        </div>
                        <div style={{ color: 'var(--text-muted)', marginTop: '0.2rem' }}>{n.message}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {currentUser && (
            <div className="user-pill">
              <span>{currentUser.name}</span>
              <span className="role-chip">{currentUser.role}</span>
            </div>
          )}

          <button type="button" className="btn btn-secondary btn-sm" onClick={onOpenAuth}>
            Login / Registo
          </button>
        </div>
      </header>

      <div className="body-layout">
        <aside className="sidebar">
          {['Descoberta', 'Priorização', 'Execução', 'Entrega'].map((group) => (
            <React.Fragment key={group}>
              <div className="sidebar-section-label">{group}</div>
              {SCREENS.filter((s) => s.group === group).map((screen) => (
                <button
                  key={screen.id}
                  type="button"
                  className={`nav-item ${activeScreen === screen.id ? 'active' : ''}`}
                  onClick={() => onSelectScreen(screen.id)}
                >
                  <span className="nav-num">{screen.num}</span>
                  <span>{screen.label}</span>
                </button>
              ))}
            </React.Fragment>
          ))}
        </aside>

        <main className="main-content">{children}</main>
      </div>
    </div>
  );
}
