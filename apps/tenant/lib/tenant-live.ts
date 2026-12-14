import { parseApiErrorMessage } from '@/lib/api-error-message';

const API_BASE = `${process.env.NEXT_PUBLIC_API_URL ?? '/api'}/v1`;

async function readJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    ...init,
  });
  if (!response.ok) {
    let body: unknown = null;
    try {
      body = await response.json();
    } catch {
      body = null;
    }
    throw new Error(parseApiErrorMessage(body, response.status, 'Could not load this page'));
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export type LiveProfile = {
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
  phone?: string | null;
};

export type LiveHouseholdMember = {
  id: string;
  name: string | null;
  role: string;
  isSelf: boolean;
  propertyAddress: string | null;
};

export type LiveSession = {
  id: string;
  createdAt: string;
  userAgent: string | null;
};

export function fetchLiveProfile(): Promise<LiveProfile> {
  return readJson<LiveProfile>('/me');
}

export function fetchHousehold(): Promise<LiveHouseholdMember[]> {
  return readJson<LiveHouseholdMember[]>('/tenant/household');
}

export function fetchSessions(): Promise<LiveSession[]> {
  return readJson<LiveSession[]>('/me/sessions');
}

export function revokeSession(sessionId: string): Promise<void> {
  return readJson<void>(`/me/sessions/${encodeURIComponent(sessionId)}`, { method: 'DELETE' });
}
