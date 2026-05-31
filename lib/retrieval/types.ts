import { RetrievalConfig } from "@/lib/retrieval/config";

export type DocumentStatus = "draft" | "reviewed" | "active" | "outdated" | "disabled";
export type ChunkStatus = "active" | "disabled";

export interface RetrievalChunkCandidate {
  chunkId: string;
  documentId: string;
  sourceId: string;
  title: string;
  institution: string;
  url: string;
  text: string;
  chunkIndex: number;
  tokenCount: number;
  fetchedAt: number;
  documentStatus: DocumentStatus;
  chunkStatus: ChunkStatus;
  vectorScore: number;
}

export interface RankedRetrievalChunk extends RetrievalChunkCandidate {
  keywordScore: number;
  score: number;
}

export interface RetrievalDebugChunk {
  chunkId: string;
  title: string;
  url: string;
  score: number;
  chunkIndex: number;
  preview: string;
}

export interface RetrievalDebugOutput {
  question: string;
  retrievedChunks: RetrievalDebugChunk[];
  shouldAnswer: boolean;
  refusalReason?: string;
}

export interface RetrievalSelectionResult {
  chunks: RankedRetrievalChunk[];
  debug: RetrievalDebugOutput;
  config: RetrievalConfig;
  onlyInactiveMatches: boolean;
}

