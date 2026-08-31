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

/** Reported by the API so the editor never has to guess whether AI will work. */
export interface AiStatus {
  available: boolean;
  model: string | null;
  searchModel: string | null;
  maxSteps: number;
  tools: string[];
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
