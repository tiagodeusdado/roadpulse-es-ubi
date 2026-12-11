const BASE = '/api';

let authToken = localStorage.getItem('roadpulse_token') || '';

export function setAuthToken(token) {
  authToken = token || '';
  if (token) {
    localStorage.setItem('roadpulse_token', token);
  } else {
    localStorage.removeItem('roadpulse_token');
  }
}

async function request(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Erro HTTP ${res.status}`);
  }
  return data;
}

export const api = {
  login: (email, password) =>
    request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  register: (payload) =>
    request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getUsers: () => request('/users'),
  getWorkspaces: () => request('/workspaces'),
  getFeatures: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, v);
    });
    const query = qs.toString();
    return request(`/features${query ? `?${query}` : ''}`);
  },
  getFeatureDetail: (id) => request(`/features/${id}`),
  createFeature: (payload) =>
    request('/features', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateFeature: (id, payload) =>
    request(`/features/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  toggleVote: (id, user_id) =>
    request(`/features/${id}/vote`, {
      method: 'POST',
      body: JSON.stringify({ user_id }),
    }),
  addComment: (id, payload) =>
    request(`/features/${id}/comments`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  aiPrioritize: (id, payload) =>
    request(`/features/${id}/ai-prioritize`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  generateStories: (id) =>
    request(`/features/${id}/generate-stories`, {
      method: 'POST',
    }),
  getMetrics: () => request('/metrics'),
  getSprints: () => request('/sprints'),
  createSprint: (payload) =>
    request('/sprints', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getReleases: () => request('/releases'),
  createRelease: (payload) =>
    request('/releases', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getDependencies: () => request('/dependencies'),
  createDependency: (payload) =>
    request('/dependencies', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
