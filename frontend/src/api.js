export const API_BASE = (
  import.meta.env.VITE_API_URL ??
  (import.meta.env.PROD ? '/api' : 'http://localhost:3000')
).replace(/\/$/, '');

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

// Multi-photo upload for Our Memories albums (uploads in small batches so each request stays under Vercel's 4.5 MB limit)
export async function uploadImages(files, token) {
  const list = Array.from(files);
  const results = [];
  const batchSize = 3;
  for (let i = 0; i < list.length; i += batchSize) {
    const chunk = list.slice(i, i + batchSize);
    const uploaded = await Promise.all(chunk.map((file) => uploadImage(file, token)));
    results.push(...uploaded);
  }
  return { files: results };
}

export function resolveMediaUrl(url) {
  if (!url) return '';
  if (url.startsWith('/uploads/')) return `${API_BASE}${url}`;
  return url;
}
