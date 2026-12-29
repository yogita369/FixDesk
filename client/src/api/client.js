const API_BASE = import.meta.env.VITE_API_URL || '/api';
const TOKEN_KEY = 'fixdesk_token';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  let data = {};
  try {
    data = await response.json();
  } catch {
    data = {};
  }

  if (!response.ok) {
    const error = new Error(data.error || `Request failed (${response.status})`);
    error.status = response.status;
    throw error;
  }

  return data;
}

export const authApi = {
  register: (payload) => request('/auth/register', { method: 'POST', body: payload }),
  login: (payload) => request('/auth/login', { method: 'POST', body: payload }),
  me: () => request('/auth/me'),
};

export const complaintsApi = {
  meta: () => request('/complaints/meta'),
  stats: () => request('/complaints/stats'),
  list: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        query.set(key, String(value));
      }
    });
    const qs = query.toString();
    return request(`/complaints${qs ? `?${qs}` : ''}`);
  },
  get: (id) => request(`/complaints/${id}`),
  create: (payload) => request('/complaints', { method: 'POST', body: payload }),
  assign: (id, assignedTo) =>
    request(`/complaints/${id}/assign`, { method: 'PATCH', body: { assignedTo } }),
  updateStatus: (id, status, note) =>
    request(`/complaints/${id}/status`, { method: 'PATCH', body: { status, note } }),
  remove: (id) => request(`/complaints/${id}`, { method: 'DELETE' }),
};
