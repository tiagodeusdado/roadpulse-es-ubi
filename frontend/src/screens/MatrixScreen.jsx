import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { StatusBadge } from '../components/StatusBadge';

function classifyQuadrant(f) {
  const highImpact = (f.impact_score ?? 5) >= 6;
  const lowEffort = (f.effort_score ?? 5) <= 5;
  if (highImpact && lowEffort) return 'quickwins';
  if (highImpact && !lowEffort) return 'strategic';
  if (!highImpact && lowEffort) return 'fillins';
  return 'low';
}

export function MatrixScreen({ features, onRefresh, onOpenBacklog }) {
  const [selectedId, setSelectedId] = useState(features[0]?.id || null);
  const selected = features.find((f) => f.id === selectedId) || features[0] || null;

  const [impact, setImpact] = useState(selected?.impact_score ?? 5);
  const [effort, setEffort] = useState(selected?.effort_score ?? 5);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (selected) {
      setImpact(selected.impact_score ?? 5);
      setEffort(selected.effort_score ?? 5);
    }
  }, [selected?.id, selected?.impact_score, selected?.effort_score]);

  const activeFeatures = features.filter((f) => f.status !== 'Rejected');
  const quadrants = {
    quickwins: activeFeatures.filter((f) => classifyQuadrant(f) === 'quickwins'),
    strategic: activeFeatures.filter((f) => classifyQuadrant(f) === 'strategic'),
    fillins: activeFeatures.filter((f) => classifyQuadrant(f) === 'fillins'),
    low: activeFeatures.filter((f) => classifyQuadrant(f) === 'low'),
  };

  async function handleAiPrioritize() {
    if (!selected) return;
    setBusy(true);
    setMessage('');
    setError('');
    try {
      const updated = await api.aiPrioritize(selected.id, {
        impact_score: Number(impact),
        effort_score: Number(effort),
      });
      setMessage(`Score IA recalculado: ${updated.ai_priority_score}/100`);
      await onRefresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleGenerateStories() {
    if (!selected) return;
    setBusy(true);
    setMessage('');
    setError('');
    try {
      const res = await api.generateStories(selected.id);
      setMessage(
        `${res.user_stories.length} User Stories geradas por IA! Estado atual: ${res.feature.status}.`
      );
      await onRefresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Matriz de Priorização &amp; Triagem IA</h1>
          <p className="page-subtitle">
            Avalie Impacto vs. Esforço na matriz 2×2, calcule a prioridade assistida por IA e aprove pedidos para gerar User Stories.
          </p>
        </div>
      </div>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        {/* Left: 2x2 Matrix */}
        <div className="matrix-grid">
          <div className="quadrant quadrant-quickwins">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong>🚀 Quick Wins</strong>
              <span className="tag-chip">Alto Impacto · Baixo Esforço</span>
            </div>
            {quadrants.quickwins.map((f) => (
              <div
                key={f.id}
                className={`quadrant-item ${selected?.id === f.id ? 'selected' : ''}`}
                onClick={() => setSelectedId(f.id)}
              >
                <div style={{ fontWeight: 600 }}>{f.title}</div>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                  IA: {f.ai_priority_score} · ▲ {f.votes_count} · {f.status}
                </div>
              </div>
            ))}
          </div>

          <div className="quadrant quadrant-strategic">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong>🎯 Projetos Estratégicos</strong>
              <span className="tag-chip">Alto Impacto · Alto Esforço</span>
            </div>
            {quadrants.strategic.map((f) => (
              <div
                key={f.id}
                className={`quadrant-item ${selected?.id === f.id ? 'selected' : ''}`}
                onClick={() => setSelectedId(f.id)}
              >
                <div style={{ fontWeight: 600 }}>{f.title}</div>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                  IA: {f.ai_priority_score} · ▲ {f.votes_count} · {f.status}
                </div>
              </div>
            ))}
          </div>

          <div className="quadrant quadrant-fillins">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong>🧩 Fill-ins</strong>
              <span className="tag-chip">Baixo Impacto · Baixo Esforço</span>
            </div>
            {quadrants.fillins.map((f) => (
              <div
                key={f.id}
                className={`quadrant-item ${selected?.id === f.id ? 'selected' : ''}`}
                onClick={() => setSelectedId(f.id)}
              >
                <div style={{ fontWeight: 600 }}>{f.title}</div>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                  IA: {f.ai_priority_score} · ▲ {f.votes_count} · {f.status}
                </div>
              </div>
            ))}
          </div>

          <div className="quadrant quadrant-low">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong>⏳ Baixa Prioridade</strong>
              <span className="tag-chip">Baixo Impacto · Alto Esforço</span>
            </div>
            {quadrants.low.map((f) => (
              <div
                key={f.id}
                className={`quadrant-item ${selected?.id === f.id ? 'selected' : ''}`}
                onClick={() => setSelectedId(f.id)}
              >
                <div style={{ fontWeight: 600 }}>{f.title}</div>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                  IA: {f.ai_priority_score} · ▲ {f.votes_count} · {f.status}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Triage & AI Panel */}
        <div className="card">
          {!selected ? (
            <p style={{ color: 'var(--text-muted)' }}>Selecione um pedido na matriz.</p>
          ) : (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', marginBottom: '0.75rem' }}>
                <div>
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    Pedido #{selected.id} · {selected.category}
                  </span>
                  <h2 style={{ fontSize: '1.15rem' }}>{selected.title}</h2>
                </div>
                <StatusBadge status={selected.status} />
              </div>

              <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
                {selected.description}
              </p>

              {error && <div className="alert-error">{error}</div>}
              {message && <div className="alert-success">{message}</div>}

              <div className="form-group">
                <label className="form-label">
                  Impacto no Negócio / Cliente: <strong>{impact}/10</strong>
                </label>
                <input
                  type="range"
                  min="1"
                  max="10"
                  value={impact}
                  onChange={(e) => setImpact(Number(e.target.value))}
                  style={{ width: '100%' }}
                />
              </div>

              <div className="form-group">
                <label className="form-label">
                  Esforço Técnico Estimado: <strong>{effort}/10</strong>
                </label>
                <input
                  type="range"
                  min="1"
                  max="10"
                  value={effort}
                  onChange={(e) => setEffort(Number(e.target.value))}
                  style={{ width: '100%' }}
                />
              </div>

              <div
                style={{
                  padding: '0.85rem',
                  borderRadius: '8px',
                  background: 'var(--primary-soft)',
                  marginBottom: '1rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, color: 'var(--primary)' }}>
                  <span>✨ Score de Prioridade IA</span>
                  <span>{selected.ai_priority_score ?? 0} / 100</span>
                </div>
                <p style={{ fontSize: '0.85rem', marginTop: '0.35rem', color: 'var(--text)' }}>
                  {selected.ai_rationale || 'Clique em "Calcular Prioridade IA" para gerar a justificação.'}
                </p>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleAiPrioritize}
                  disabled={busy}
                >
                  ✨ Calcular Prioridade IA
                </button>
                <button
                  type="button"
                  className="btn btn-success"
                  onClick={handleGenerateStories}
                  disabled={busy}
                >
                  ⚡ Aprovar &amp; Gerar User Stories IA
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={onOpenBacklog}
                >
                  Ir para Product Backlog →
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
