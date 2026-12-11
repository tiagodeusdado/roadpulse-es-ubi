import React, { useState } from 'react';
import { api } from '../api';

export const DEMO_ACCOUNTS = [
  { label: 'PO (Sofia)', email: 'sofia@roadpulse.io', role: 'ProductOwner' },
  { label: 'Cliente (Diogo)', email: 'diogo@clientcorp.pt', role: 'Client' },
  { label: 'Dev (Rafael)', email: 'rafael@roadpulse.io', role: 'Developer' },
];

export function AuthModal({ onClose, onSuccess }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('sofia@roadpulse.io');
  const [password, setPassword] = useState('123456');
  const [role, setRole] = useState('Client');
  const [teamName, setTeamName] = useState('External Client');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data =
        mode === 'login'
          ? await api.login(email, password)
          : await api.register({ name, email, password, role, team_name: teamName });
      onSuccess(data);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleQuickLogin(demoEmail) {
    setError('');
    setLoading(true);
    try {
      const data = await api.login(demoEmail, '123456');
      onSuccess(data);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h2>{mode === 'login' ? 'Iniciar Sessão no RoadPulse' : 'Criar Conta RoadPulse'}</h2>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
            Fechar
          </button>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
          <button
            type="button"
            className={`btn btn-sm ${mode === 'login' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setMode('login')}
          >
            Login
          </button>
          <button
            type="button"
            className={`btn btn-sm ${mode === 'register' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setMode('register')}
          >
            Registo
          </button>
        </div>

        {error && <div className="alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          {mode === 'register' && (
            <>
              <div className="form-group">
                <label className="form-label">Nome completo</label>
                <input
                  className="input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Ana Silva"
                  required
                />
              </div>
              <div className="grid-2" style={{ gap: '0.75rem' }}>
                <div className="form-group">
                  <label className="form-label">Perfil</label>
                  <select className="select" value={role} onChange={(e) => setRole(e.target.value)}>
                    <option value="Client">Client</option>
                    <option value="ProductOwner">ProductOwner</option>
                    <option value="Developer">Developer</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Equipa / Empresa</label>
                  <input
                    className="input"
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                  />
                </div>
              </div>
            </>
          )}

          <div className="form-group">
            <label className="form-label">Email</label>
            <input
              type="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              type="password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
            {loading ? 'A processar...' : mode === 'login' ? 'Entrar' : 'Registar e Entrar'}
          </button>
        </form>

        <div style={{ marginTop: '1.15rem', paddingTop: '1rem', borderTop: '1px solid var(--border)' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
            Acesso rápido 1-clique (password: <code>123456</code>):
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => handleQuickLogin(acc.email)}
                disabled={loading}
              >
                {acc.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
