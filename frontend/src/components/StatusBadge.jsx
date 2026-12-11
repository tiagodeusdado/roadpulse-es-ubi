import React from 'react';

export const FEATURE_STATUSES = [
  'Submitted',
  'Under Review',
  'Planned',
  'In Progress',
  'Released',
  'Rejected',
];

export const FEATURE_CATEGORIES = [
  'Segurança',
  'UX / Portal',
  'Workflow',
  'IA & Automação',
  'Roadmap',
  'Analytics',
  'Mobile',
  'Integrações',
  'Colaboração',
  'Geral',
];

export function StatusBadge({ status }) {
  const safeClass = String(status || 'Submitted').replace(/\s+/g, '-');
  return <span className={`status-badge status-${safeClass}`}>{status}</span>;
}
