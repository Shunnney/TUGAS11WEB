export const API_BASE = (import.meta.env.VITE_API_URL ?? 'http://localhost:3000').replace(/\/$/, '');

// Attaches "Authorization: Bearer <token>" when a token is provided
export async function api(path, { method = 'GET', body, token } = {}) {
  const res = await fetch(API_BASE + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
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

// Single photo upload (avatars, wishlist thumbnails, countdown cover)
export async function uploadImage(file, token) {
  const form = new FormData();
  form.append('file', file);
  const res = await fetch(`${API_BASE}/uploads/image`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: form,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(Array.isArray(data.message) ? data.message.join(', ') : data.message || 'Upload failed');
    err.status = res.status;
    throw err;
  }
  return data;
}

// Multi-photo upload for Our Memories albums (up to 15 images per session)
export async function uploadImages(files, token) {
  const form = new FormData();
  for (const file of files) {
    form.append('files', file);
  }
  const res = await fetch(`${API_BASE}/uploads/images`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: form,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(Array.isArray(data.message) ? data.message.join(', ') : data.message || 'Upload failed');
    err.status = res.status;
    throw err;
  }
  return data;
}

export function resolveMediaUrl(url) {
  if (!url) return '';
  if (url.startsWith('/uploads/')) return `${API_BASE}${url}`;
  return url;
}
