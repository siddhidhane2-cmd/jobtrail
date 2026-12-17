// Thin fetch wrapper. Throws ApiError with the server's message and field errors.
export class ApiError extends Error {
  constructor(message, errors = [], status = 0) {
    super(message);
    this.errors = errors;
    this.status = status;
  }
}

async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(`/api${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
  } catch {
    throw new ApiError('Cannot reach the server. Check that the API is running.');
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.message || 'Request failed', data.errors, res.status);
  return data;
}

export const STATUSES = ['wishlist', 'applied', 'interview', 'offer', 'rejected'];

export const api = {
  list: (params) => request(`/applications?${new URLSearchParams(params)}`),
  stats: () => request('/applications/stats'),
  create: (body) => request('/applications', { method: 'POST', body: JSON.stringify(body) }),
  update: (id, body) => request(`/applications/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  remove: (id) => request(`/applications/${id}`, { method: 'DELETE' }),
};
