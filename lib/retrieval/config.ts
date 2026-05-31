export interface RetrievalConfig {
  topK: number;
  minScore: number;
  maxChunksPerDocument: number;
  maxContextTokens: number;
  requireActiveDocuments: boolean;
  maxChunksPerSource: number;
  keywordFallbackScore: number;
}

export const retrievalConfig: RetrievalConfig = {
  topK: 8,
  minScore: 0.68,
  maxChunksPerDocument: 3,
  maxContextTokens: 6000,
  requireActiveDocuments: true,
  maxChunksPerSource: 3,
  keywordFallbackScore: 0.3
};

