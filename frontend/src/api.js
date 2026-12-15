const BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

// Small fetch wrapper: attaches "Authorization: Bearer <token>" when a token is given
export async function api(path, { method = 'GET', body, token } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(Array.isArray(data.message) ? data.message.join(', ') : data.message || 'Something went wrong');
    err.status = res.status;
    throw err;
  }
  return data;
}
