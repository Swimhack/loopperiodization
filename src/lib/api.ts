import type {
  AiStatus,
  CmsDocument,
  CmsRevision,
  Json,
  PublishedContentFile,
  SessionInfo,
  UploadedImage,
} from './api-types';

/**
 * nginx maps /admin-api/ onto the API service's /api/ prefix, so paths here are
 * written without it. Authentication rides on an HttpOnly cookie, which is why
 * every request opts into credentials.
 */
const API_BASE = import.meta.env.VITE_API_BASE_URL || '/admin-api';

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, { credentials: 'include', ...init });
  } catch {
    throw new ApiError('Could not reach the server. Check your connection and try again.', 0);
  }

  const isJson = response.headers.get('content-type')?.includes('application/json');
  const body = isJson ? await response.json().catch(() => null) : null;

  if (!response.ok) {
    throw new ApiError(body?.error ?? `Request failed (${response.status})`, response.status);
  }
  return body as T;
}

function json(method: string, payload: unknown): RequestInit {
  return {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  };
}

export const api = {
  session(): Promise<SessionInfo> {
    return request<SessionInfo>('/auth/me');
  },

  signIn(email: string, password: string): Promise<SessionInfo> {
    return request<SessionInfo>('/auth/login', json('POST', { email, password }));
  },

  signOut(): Promise<{ signedOut: boolean }> {
    return request('/auth/logout', { method: 'POST' });
  },

  async documents(): Promise<CmsDocument[]> {
    const { documents } = await request<{ documents: CmsDocument[] }>('/cms/documents');
    return documents;
  },

  saveDraft(key: string, content: Json): Promise<void> {
    return request(`/cms/documents/${encodeURIComponent(key)}/draft`, json('PATCH', { content }));
  },

  publish(key: string, note?: string): Promise<void> {
    return request(`/cms/documents/${encodeURIComponent(key)}/publish`, json('POST', { note }));
  },

  async revisions(key: string): Promise<CmsRevision[]> {
    const { revisions } = await request<{ revisions: CmsRevision[] }>(
      `/cms/documents/${encodeURIComponent(key)}/revisions`,
    );
    return revisions;
  },

  restoreRevision(id: string): Promise<void> {
    return request(`/cms/revisions/${encodeURIComponent(id)}/restore`, { method: 'POST' });
  },

  uploadImage(documentKey: string, file: File): Promise<UploadedImage> {
    // Sent as a raw body rather than multipart: the server names the object
    // itself and verifies the bytes, so nothing from the client reaches a path.
    return request<UploadedImage>(`/cms/media?document=${encodeURIComponent(documentKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': file.type || 'application/octet-stream' },
      body: file,
    });
  },

  /**
   * Whether the server has its own inference credential. The editor asks so it
   * can say plainly that AI is unconfigured rather than failing on first use.
   */
  aiStatus(): Promise<AiStatus> {
    return request<AiStatus>('/cms/ai/status');
  },

  /**
   * Legacy whole-document rewrite against a key the administrator supplies
   * themselves. Retained as an optional upgrade; /edit does not require it.
   */
  async editWithAi(payload: {
    apiKey: string;
    documentTitle: string;
    selectedField: string;
    content: Json;
    prompt: string;
  }): Promise<Json> {
    const { content } = await request<{ content: Json }>('/cms/chat', json('POST', payload));
    return content;
  },

  submitContact(payload: {
    name: string;
    email: string;
    goal: string;
    message: string;
  }): Promise<{ received: boolean }> {
    return request('/contact', json('POST', payload));
  },
};

/**
 * Published content is a static file written at publish time, so public pages
 * do not depend on the API or the database being reachable.
 */
export async function fetchPublishedContent(): Promise<Record<string, Json>> {
  const response = await fetch('/content.json', { cache: 'no-cache' });
  if (!response.ok) throw new ApiError('No published content', response.status);
  const file = (await response.json()) as PublishedContentFile;
  return file?.documents ?? {};
}
