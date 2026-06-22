export async function apiFetch(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    credentials: 'same-origin',
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    // no body
  }
  if (!res.ok) {
    const message = data?.error || `Request failed (${res.status})`;
    const err = new Error(message);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const api = {
  get: (url) => apiFetch(url),
  post: (url, body) => apiFetch(url, { method: 'POST', body: JSON.stringify(body || {}) }),
  patch: (url, body) => apiFetch(url, { method: 'PATCH', body: JSON.stringify(body || {}) }),
  put: (url, body) => apiFetch(url, { method: 'PUT', body: JSON.stringify(body || {}) }),
  delete: (url) => apiFetch(url, { method: 'DELETE' }),
};
