const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1';

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem('omnicommerce_token');
}

export function getAdminToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem('omnicommerce_admin_token');
}

export function saveAdminToken(token: string) {
  window.localStorage.setItem('omnicommerce_admin_token', token);
}

export type AdminProfile = { id: string; email: string; role: string; countryCodes: string[] };

export function saveAdminProfile(profile: AdminProfile) {
  window.localStorage.setItem('omnicommerce_admin_profile', JSON.stringify(profile));
}

export function getAdminProfile(): AdminProfile | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem('omnicommerce_admin_profile');
    return raw ? JSON.parse(raw) as AdminProfile : null;
  } catch {
    return null;
  }
}

export function clearAdminToken() {
  window.localStorage.removeItem('omnicommerce_admin_token');
  window.localStorage.removeItem('omnicommerce_admin_profile');
}

async function request<T>(
  path: string,
  options: { method?: string; body?: unknown; auth?: boolean } = {},
): Promise<T> {
  const { method = 'GET', body, auth = true } = options;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (auth) {
    const isPlatformAdminPath = path.startsWith('/admin/') || path.startsWith('/platform/');
    const token = isPlatformAdminPath ? getAdminToken() : getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    let message = res.statusText;
    try {
      const errBody = await res.json();
      message = errBody.message ?? message;
    } catch {
      // response wasn't JSON - fall back to statusText
    }
    throw new ApiError(res.status, Array.isArray(message) ? message.join(', ') : message);
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown, opts?: { auth?: boolean }) =>
    request<T>(path, { method: 'POST', body, auth: opts?.auth }),
  patch: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PATCH', body }),
  put: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PUT', body }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
};

export function saveToken(token: string) {
  window.localStorage.setItem('omnicommerce_token', token);
}

export function clearToken() {
  window.localStorage.removeItem('omnicommerce_token');
}

export function getStoredToken() {
  return getToken();
}
