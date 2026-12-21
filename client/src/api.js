const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001/api').replace(
  /\/$/,
  ''
);

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message = data?.error || `Request failed with status ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    error.details = data?.details || null;
    throw error;
  }

  return data;
}

export function checkHealth() {
  return request('/health');
}

export function fetchStats() {
  return request('/issues/stats');
}

export function fetchIssues(filters = {}) {
  const params = new URLSearchParams();
  if (filters.search?.trim()) params.set('search', filters.search.trim());
  if (filters.status) params.set('status', filters.status);
  if (filters.priority) params.set('priority', filters.priority);
  if (filters.category) params.set('category', filters.category);
  if (filters.sort) params.set('sort', filters.sort);

  const query = params.toString();
  return request(`/issues${query ? `?${query}` : ''}`);
}

export function fetchKnowledgeBase(filters = {}) {
  const params = new URLSearchParams();
  if (filters.search?.trim()) params.set('search', filters.search.trim());
  if (filters.category) params.set('category', filters.category);

  const query = params.toString();
  return request(`/issues/knowledge-base${query ? `?${query}` : ''}`);
}

export function fetchIssueById(id) {
  return request(`/issues/${id}`);
}

export function createIssue(payload) {
  return request('/issues', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export function updateIssue(id, payload) {
  return request(`/issues/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload)
  });
}

export function deleteIssue(id) {
  return request(`/issues/${id}`, {
    method: 'DELETE'
  });
}

export function startInvestigation(id, actorName) {
  return request(`/issues/${id}/start`, {
    method: 'PATCH',
    body: JSON.stringify({ actorName })
  });
}

export function resolveIssue(id, payload) {
  return request(`/issues/${id}/resolve`, {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export function closeIssue(id, payload) {
  return request(`/issues/${id}/close`, {
    method: 'PATCH',
    body: JSON.stringify(payload)
  });
}

export function reopenIssue(id, payload) {
  return request(`/issues/${id}/reopen`, {
    method: 'PATCH',
    body: JSON.stringify(payload)
  });
}

export function addComment(id, payload) {
  return request(`/issues/${id}/comments`, {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}
