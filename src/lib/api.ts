import { createClient } from './supabase/client';

const BASE_URL = process.env.NEXT_PUBLIC_BACKEND_URL ?? 'http://localhost:3001';

async function getAuthHeaders(): Promise<HeadersInit> {
  const supabase = createClient();
  // getUser() forces a refresh if session is stale; more reliable than getSession()
  const { data: { session } } = await supabase.auth.getSession();
  const token = session?.access_token;
  if (!token) throw new Error('Not authenticated');
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = await getAuthHeaders();
  const res = await fetch(`${BASE_URL}/api${path}`, {
    ...options,
    headers: { ...headers, ...(options.headers ?? {}) },
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(err.message ?? 'Request failed');
  }

  return res.json();
}

export const api = {
  leaveRequests: {
    list: () => request('/leave-requests'),
    get: (id: string) => request(`/leave-requests/${id}`),
    create: (body: unknown) => request('/leave-requests', { method: 'POST', body: JSON.stringify(body) }),
    approve: (id: string, action: 'approve' | 'reject') =>
      request(`/leave-requests/${id}/approve?action=${action}`, { method: 'POST' }),
  },
  users: {
    me: () => request('/users/me'),
    list: () => request('/users'),
    create: (body: unknown) => request('/users', { method: 'POST', body: JSON.stringify(body) }),
    linkLineLogin: (body: { code: string; redirect_uri: string }) =>
      request('/users/me/line-login', { method: 'POST', body: JSON.stringify(body) }),
    update: (id: string, body: unknown) =>
      request(`/users/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    getQuotas: (id: string) => request(`/users/${id}/quotas`),
    upsertQuota: (id: string, body: unknown) =>
      request(`/users/${id}/quotas`, { method: 'POST', body: JSON.stringify(body) }),
  },
  approvalConfigs: {
    list: () => request('/approval-configs'),
    getByUser: (userId: string) => request(`/approval-configs/users/${userId}`),
    saveChain: (userId: string, approver_ids: string[]) =>
      request(`/approval-configs/users/${userId}`, {
        method: 'POST',
        body: JSON.stringify({ approver_ids }),
      }),
  },
  holidays: {
    list: () => request('/holidays'),
    create: (body: unknown) => request('/holidays', { method: 'POST', body: JSON.stringify(body) }),
    delete: (id: number) => request(`/holidays/${id}`, { method: 'DELETE' }),
  },
};
