import { selectRetrievalChunks } from "@/lib/retrieval/ranker";
import { RetrievalChunkCandidate } from "@/lib/retrieval/types";

function candidate(overrides: Partial<RetrievalChunkCandidate> = {}): RetrievalChunkCandidate {
  return {
    chunkId: "chunk-1",
    documentId: "doc-1",
    sourceId: "source-1",
    title: "Belge",
    institution: "Kurum",
    url: "https://example.com/a",
    text: "başvuru desteği şartları resmi metin",
    chunkIndex: 0,
    tokenCount: 30,
    fetchedAt: Date.now(),
    documentStatus: "active",
    chunkStatus: "active",
    vectorScore: 0.8,
    ...overrides
  };
}

describe("retrieval ranker", () => {
  it("filters out disabled chunks", () => {
    const result = selectRetrievalChunks("başvuru şartları", [
      candidate({ chunkId: "a", chunkStatus: "disabled", vectorScore: 0.9 }),
      candidate({ chunkId: "b", vectorScore: 0.9 })
    ]);
    expect(result.chunks).toHaveLength(1);
    expect(result.chunks[0].chunkId).toBe("b");
  });

  it("requires active document by default", () => {
    const result = selectRetrievalChunks("başvuru şartları", [
      candidate({ chunkId: "a", documentStatus: "outdated", vectorScore: 0.95 })
    ]);
    expect(result.chunks).toHaveLength(0);
    expect(result.onlyInactiveMatches).toBe(true);
  });

  it("supports keyword fallback below vector threshold", () => {
    const result = selectRetrievalChunks(
      "başvuru desteği",
      [candidate({ chunkId: "a", vectorScore: 0.2, text: "başvuru desteği başvuru destek açıklaması" })],
      { minScore: 0.9, keywordFallbackScore: 0.2 }
    );
    expect(result.chunks).toHaveLength(1);
  });

  it("deduplicates near-identical chunks", () => {
    const result = selectRetrievalChunks("başvuru", [
      candidate({ chunkId: "a", text: "aynı metin örneği", vectorScore: 0.9 }),
      candidate({ chunkId: "b", text: "aynı metin örneği", vectorScore: 0.88 })
    ]);
    expect(result.chunks).toHaveLength(1);
  });

  it("enforces max chunks per document", () => {
    const result = selectRetrievalChunks(
      "başvuru",
      [
        candidate({ chunkId: "a", documentId: "doc-1", vectorScore: 0.95, text: "başvuru metni bir" }),
        candidate({ chunkId: "b", documentId: "doc-1", vectorScore: 0.94, text: "başvuru metni iki" }),
        candidate({ chunkId: "c", documentId: "doc-1", vectorScore: 0.93, text: "başvuru metni üç" })
      ],
      { maxChunksPerDocument: 2, topK: 5 }
    );
    expect(result.chunks).toHaveLength(2);
  });

  it("enforces max context tokens", () => {
    const result = selectRetrievalChunks(
      "başvuru",
      [
        candidate({ chunkId: "a", tokenCount: 4000, vectorScore: 0.95, text: "başvuru metni bir" }),
        candidate({ chunkId: "b", tokenCount: 3000, vectorScore: 0.94, text: "başvuru metni iki" }),
        candidate({ chunkId: "c", tokenCount: 100, vectorScore: 0.93, text: "başvuru metni üç" })
      ],
      { maxContextTokens: 4100, topK: 5 }
    );
    expect(result.chunks.map((item) => item.chunkId)).toEqual(["a", "c"]);
  });

  it("applies source diversity control", () => {
    const result = selectRetrievalChunks(
      "başvuru",
      [
        candidate({ chunkId: "a", sourceId: "s1", vectorScore: 0.95, text: "başvuru metni bir" }),
        candidate({ chunkId: "b", sourceId: "s1", vectorScore: 0.94, text: "başvuru metni iki" }),
        candidate({ chunkId: "c", sourceId: "s1", vectorScore: 0.93, text: "başvuru metni üç" }),
        candidate({ chunkId: "d", sourceId: "s2", vectorScore: 0.92, text: "başvuru metni dört" })
      ],
      { topK: 4, maxChunksPerSource: 2 }
    );
    expect(result.chunks.filter((item) => item.sourceId === "s1")).toHaveLength(2);
  });

  it("returns refusal reason when no candidates survive", () => {
    const result = selectRetrievalChunks("tamamen alakasız soru", [candidate({ chunkId: "a", vectorScore: 0.1 })], {
      minScore: 0.95,
      keywordFallbackScore: 1.1
    });
    expect(result.debug.shouldAnswer).toBe(false);
    expect(result.debug.refusalReason).toBeTruthy();
  });
});
