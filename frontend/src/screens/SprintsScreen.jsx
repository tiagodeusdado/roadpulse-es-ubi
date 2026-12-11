import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { StatusBadge } from '../components/StatusBadge';

export function SprintsScreen({ features, onRefresh }) {
  const [sprints, setSprints] = useState([]);
  const [users, setUsers] = useState([]);
  const [name, setName] = useState('');
  const [goal, setGoal] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [status, setStatus] = useState('Planned');
  const [busy, setBusy] = useState(false);

  async function loadSprintsAndUsers() {
    try {
      const [spList, userList] = await Promise.all([api.getSprints(), api.getUsers()]);
      setSprints(spList);
      setUsers(userList);
    } catch (err) {
      console.error(err);
    }
  }

  useEffect(() => {
    loadSprintsAndUsers();
  }, []);

  async function handleCreateSprint(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await api.createSprint({
        name,
        goal,
        start_date: startDate || null,
        end_date: endDate || null,
        status,
      });
      setName('');
      setGoal('');
      setStartDate('');
      setEndDate('');
      await loadSprintsAndUsers();
    } catch (err) {
      alert(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleAssign(featureId, updates) {
    try {
      await api.updateFeature(featureId, updates);
      await onRefresh();
      await loadSprintsAndUsers();
    } catch (err) {
      alert(err.message);
    }
  }

  const developers = users.filter((u) => u.role === 'Developer' || u.role === 'ProductOwner');
  const backlogCandidates = features.filter((f) => f.status !== 'Rejected');

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Planeamento de Sprints &amp; Carga da Equipa</h1>
          <p className="page-subtitle">
            Crie sprints, acompanhe a carga acumulada e aloque funcionalidades às equipas técnicas.
          </p>
        </div>
      </div>

      {/* Sprints Grid + Create Sprint */}
      <div className="grid-2" style={{ marginBottom: '1.25rem', alignItems: 'start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {sprints.map((sp) => {
            const sprintFeatures = features.filter((f) => f.sprint_id === sp.id);
            const totalEffort = sprintFeatures.reduce((acc, f) => acc + (f.effort_score || 0), 0);

            return (
              <div key={sp.id} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                  <h3 style={{ fontSize: '1.05rem' }}>{sp.name}</h3>
                  <span className="role-chip">{sp.status}</span>
                </div>
                <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>{sp.goal || 'Sem objetivo definido.'}</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '0.6rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  <span>📅 {sp.start_date || '—'} até {sp.end_date || '—'}</span>
                  <span>📦 {sprintFeatures.length} funcionalidades</span>
                  <span>⚡ Carga total: <strong>{totalEffort} pts</strong></span>
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Team Workload */}
          <div className="card">
            <h3 style={{ fontSize: '1rem', marginBottom: '0.75rem' }}>Carga por Programador / Equipa</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {developers.map((dev) => {
                const assigned = features.filter((f) => f.assignee_id === dev.id);
                const effortSum = assigned.reduce((acc, f) => acc + (f.effort_score || 0), 0);
                const pct = Math.min(100, effortSum * 4);
                return (
                  <div key={dev.id}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '0.25rem' }}>
                      <span>
                        <strong>{dev.name}</strong> <span style={{ color: 'var(--text-muted)' }}>({dev.team_name})</span>
                      </span>
                      <span>{assigned.length} features · {effortSum} pts</span>
                    </div>
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Create Sprint Form */}
          <div className="card">
            <h3 style={{ fontSize: '1rem', marginBottom: '0.75rem' }}>Criar Novo Sprint</h3>
            <form onSubmit={handleCreateSprint}>
              <div className="form-group">
                <label className="form-label">Nome do Sprint</label>
                <input
                  className="input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Sprint 4"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Objetivo (Sprint Goal)</label>
                <input
                  className="input"
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  placeholder="Ex: Fechar exportação PDF e notificações"
                />
              </div>
              <div className="grid-2" style={{ gap: '0.65rem' }}>
                <div className="form-group">
                  <label className="form-label">Início</label>
                  <input type="date" className="input" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Fim</label>
                  <input type="date" className="input" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Estado</label>
                <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
                  <option value="Planned">Planned</option>
                  <option value="Active">Active</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>
              <button type="submit" className="btn btn-primary" disabled={busy}>
                + Criar Sprint
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Quick Allocation Table */}
      <div className="card table-wrap">
        <h3 style={{ fontSize: '1rem', marginBottom: '0.75rem' }}>Alocação Rápida de Funcionalidades a Sprints &amp; Programadores</h3>
        <table className="data-table">
          <thead>
            <tr>
              <th>Funcionalidade</th>
              <th>Estado</th>
              <th>Esforço</th>
              <th>Sprint</th>
              <th>Programador Atribuído</th>
            </tr>
          </thead>
          <tbody>
            {backlogCandidates.map((f) => (
              <tr key={f.id}>
                <td>
                  <strong>#{f.id} {f.title}</strong>
                </td>
                <td><StatusBadge status={f.status} /></td>
                <td>{f.effort_score}/10</td>
                <td>
                  <select
                    className="select"
                    value={f.sprint_id ? String(f.sprint_id) : ''}
                    onChange={(e) => handleAssign(f.id, { sprint_id: e.target.value ? Number(e.target.value) : null })}
                  >
                    <option value="">Sem Sprint</option>
                    {sprints.map((sp) => (
                      <option key={sp.id} value={String(sp.id)}>{sp.name}</option>
                    ))}
                  </select>
                </td>
                <td>
                  <select
                    className="select"
                    value={f.assignee_id ? String(f.assignee_id) : ''}
                    onChange={(e) => handleAssign(f.id, { assignee_id: e.target.value ? Number(e.target.value) : null })}
                  >
                    <option value="">Por atribuir</option>
                    {developers.map((dev) => (
                      <option key={dev.id} value={String(dev.id)}>{dev.name}</option>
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
