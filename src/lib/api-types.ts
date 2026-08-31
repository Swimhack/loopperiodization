export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface CmsDocument {
  id: string;
  key: string;
  title: string;
  description: string;
  published_content: Json;
  draft_content: Json;
  version: number;
  published_at: string;
  updated_at: string;
}

export interface CmsRevision {
  id: string;
  document_id: string;
  version: number;
  content: Json;
  note: string;
  created_at: string;
}

export interface SessionInfo {
  email: string | null;
  isAdmin: boolean;
}

export interface UploadedImage {
  url: string;
  contentType: string;
  bytes: number;
}

/** Shape of the generated file the public site reads. */
export interface PublishedContentFile {
  generatedAt: string;
  documents: Record<string, Json>;
}

export type AgentToolName = 'web_search' | 'fetch_url' | 'read_cms_document' | 'propose_cms_patch';

export interface AgentFieldChange {
  path: string;
  before: Json;
  after: Json;
}

/**
 * One event from the editing assistant's stream. The turn is a sequence of
 * these rather than a single answer, because watching the tool calls happen is
 * the point of the interface.
 */
export type AgentEvent =
  | { type: 'tool_call'; id: string; name: AgentToolName | string; arguments: Record<string, Json> }
  | { type: 'tool_result'; id: string; name: string; ok: boolean; summary: string; detail: Json }
  | { type: 'patch'; content: Json; applied: AgentFieldChange[]; note: string }
  | { type: 'message'; text: string }
  | { type: 'done' }
  | { type: 'error'; message: string };

export interface AgentStatus {
  configured: boolean;
  tools: AgentToolName[];
}

export interface VoiceEvent {
  type: 'live' | 'heard' | 'idle' | 'published' | 'ended' | 'error';
  text?: string;
  document?: string;
  title?: string;
  note?: string;
  at?: string;
  applied?: AgentFieldChange[];
}

export interface VoiceStatus {
  ok: boolean;
  phone: string;
  live: boolean;
  call_id: string | null;
  updated_at: string;
  last_heard: string;
  last_publish: VoiceEvent | null;
  events: VoiceEvent[];
}

export interface AgentRequest {
  documentKey: string;
  content: Json;
  prompt: string;
  selectedFields: string[];
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
}
