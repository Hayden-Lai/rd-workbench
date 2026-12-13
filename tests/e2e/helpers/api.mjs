const API = process.env.E2E_API_URL ?? 'http://127.0.0.1:3000';

let cookie = '';

export async function api(path, { method = 'GET', body, expect = 200 } = {}) {
  const response = await fetch(`${API}/api${path}`, {
    method,
    headers: {
      'content-type': 'application/json',
      ...(cookie ? { cookie } : {}),
      ...(method !== 'GET' ? { 'x-requested-with': 'rdw' } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok && response.status !== expect) {
    const text = await response.text();
    throw new Error(`${method} ${path} -> ${response.status}: ${text}`);
  }
  const setCookie = response.headers.get('set-cookie');
  if (setCookie) cookie = setCookie.split(';')[0];
  if (response.status === 204) return null;
  return response.json();
}

export async function login(username, password) {
  return api('/auth/login', {
    method: 'POST',
    body: { username, password },
  });
}

export function logout() {
  cookie = '';
}
