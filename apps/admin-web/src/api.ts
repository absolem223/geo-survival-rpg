import type { AuditList, ErrorResponse, FictionPatch, LocationCollection, LocationDetail } from '@game/contracts';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as Partial<ErrorResponse> | null;
    throw new ApiError(res.status, body?.error ?? 'http_error', body?.message ?? `HTTP ${res.status}`);
  }
  return (await res.json()) as T;
}

export const api = {
  locations: (bbox: [number, number, number, number]) =>
    request<LocationCollection>(`/api/v1/world/locations?bbox=${bbox.map((n) => n.toFixed(6)).join(',')}`),
  location: (id: string) => request<LocationDetail>(`/api/v1/world/locations/${id}`),
  audit: (id: string) => request<AuditList>(`/api/v1/world/locations/${id}/audit`),
  updateFiction: (id: string, patch: FictionPatch, token: string) =>
    request<LocationDetail>(`/api/v1/world/locations/${id}/fiction`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
      body: JSON.stringify(patch),
    }),
};
