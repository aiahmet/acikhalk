export interface RetrievedChunkForLlm {
  chunkId: string;
  documentId: string;
  title: string;
  institution: string;
  url: string;
  quote: string;
  fetchedAt: number;
}

export type AnswerStatus = "answered" | "refused";

export interface GroundedAnswer {
  status: AnswerStatus;
  answer: string;
  citations: Array<{
    chunkId: string;
    title: string;
    institution: string;
    url: string;
    quote: string;
  }>;
  limitations: string;
}

export interface GroundedAnswerParseResult {
  parsed: GroundedAnswer;
  jsonValid: boolean;
}
