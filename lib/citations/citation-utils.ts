import { RetrievedChunkForLlm } from "@/lib/llm/types";

export function buildCitationsFromChunks(chunks: RetrievedChunkForLlm[]) {
  return chunks.map((chunk) => ({
    chunkId: chunk.chunkId,
    title: chunk.title,
    institution: chunk.institution,
    url: chunk.url,
    quote: chunk.quote
  }));
}
