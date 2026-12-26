const BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export const token = {
  get: () => { try { return localStorage.getItem('gb_token'); } catch { return null; } },
  set: (value) => {
    try {
      if (value) localStorage.setItem('gb_token', value);
      else localStorage.removeItem('gb_token');
    } catch { /* storage blocked: session lasts until reload */ }
  },
};

export async function api(path, { method = 'GET', body } = {}) {
  let response;
  try {
    response = await fetch(`${BASE}/api${path}`, {
      method,
      headers: {
        ...(body && { 'Content-Type': 'application/json' }),
        ...(token.get() && { Authorization: `Bearer ${token.get()}` }),
      },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new Error('Cannot reach the server. Check your connection and try again.');
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.message || 'Request failed');
    error.status = response.status;
    // An expired session on any screen sends the user back to login.
    if (response.status === 401 && token.get() && !path.startsWith('/auth/login')) {
      window.dispatchEvent(new Event('gb:logout'));
    }
    throw error;
  }
  return data;
}

export const taka = (value) => `৳${Number(value || 0).toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
export const date = (value) => new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
