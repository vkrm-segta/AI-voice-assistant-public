export type KnowledgeSourceType = 'website' | 'project_api' | 'manual';

export type KnowledgeVersionStatus =
  | 'draft'
  | 'processing'
  | 'ready'
  | 'active'
  | 'failed'
  | 'archived';

export type DocumentType =
  | 'about'
  | 'service'
  | 'project'
  | 'case_study'
  | 'privacy'
  | 'terms'
  | 'blog'
  | 'other';

export interface KnowledgeSource {
  id: string;
  name: string;
  type: KnowledgeSourceType;
  baseUrl?: string;
  createdAt: Date;
}

export interface KnowledgeVersion {
  id: string;
  sourceId: string;
  versionNumber: number;
  status: KnowledgeVersionStatus;
  stats: Record<string, unknown>;
  createdAt: Date;
  activatedAt?: Date;
}

export interface KnowledgeDocument {
  id: string;
  sourceId: string;
  versionId: string;
  externalId?: string;
  url?: string;
  title: string;
  content: string;
  contentHash: string;
  documentType: DocumentType;
  language: string;
  metadata: Record<string, unknown>;
  createdAt: Date;
}

export interface NormalizedKnowledgeDocument {
  externalId?: string;
  source: KnowledgeSourceType;
  title: string;
  content: string;
  url?: string;
  documentType: DocumentType;
  metadata: Record<string, unknown>;
}

export interface DocumentChunk {
  chunkIndex: number;
  content: string;
  tokenCount: number;
  metadata: Record<string, unknown>;
}

export interface KnowledgeChunk {
  id: string;
  documentId: string;
  versionId: string;
  chunkIndex: number;
  content: string;
  tokenCount: number;
  embedding?: number[];
  metadata: Record<string, unknown>;
  createdAt: Date;
}

export interface SearchOptions {
  query: string;
  topK?: number;
  minScore?: number;
  versionId?: string;
  filters?: {
    source?: KnowledgeSourceType;
    documentType?: DocumentType;
    category?: string;
  };
}

export interface RetrievedChunk {
  id: string;
  documentId: string;
  title: string;
  content: string;
  score: number;
  sourceUrl?: string;
  documentType: DocumentType;
  metadata: Record<string, unknown>;
}

export interface ToolSearchResponse {
  found: boolean;
  resultCount: number;
  context: string;
  sources: Array<{
    title: string;
    url?: string;
    documentType: string;
    category?: string;
    techStack?: string;
  }>;
}

export type VoiceConnectionState =
  | 'idle'
  | 'connecting'
  | 'connected'
  | 'listening'
  | 'thinking'
  | 'speaking'
  | 'error'
  | 'disconnected';

export type AppointmentStatus = 'confirmed' | 'cancelled' | 'completed';

export interface Appointment {
  id: string;
  name: string;
  email: string;
  bookingDate: string; // YYYY-MM-DD
  bookingTime: string; // HH:mm
  startTime?: string;
  status: AppointmentStatus;
  notes?: string;
  createdAt: Date | string;
}

export interface CreateAppointmentDto {
  name: string;
  email: string;
  date: string;
  time: string;
  notes?: string;
}

