import { buildFallbackCitations, validateCitations, validateOrBuildCitations } from "@/lib/citations/citation-validator";

const chunks = [
  {
    chunkId: "chunk-1",
    documentId: "doc-1",
    title: "Belge A",
    institution: "Kurum A",
    url: "https://example.com/a",
    text: "Başvuru süresi 30 gündür ve e-devlet üzerinden yapılır.",
    fetchedAt: 111
  },
  {
    chunkId: "chunk-2",
    documentId: "doc-2",
    title: "Belge B",
    institution: "Kurum B",
    url: "https://example.com/b",
    text: "Destek ödemesi yıllık olarak güncellenir.",
    fetchedAt: 222
  }
];

describe("citation validation", () => {
  it("accepts valid citations with matching chunk id", () => {
    const result = validateCitations(
      [{ chunkId: "chunk-1", url: "https://example.com/a", quote: "Başvuru süresi 30 gündür" }],
      chunks
    );
    expect(result.validCitations).toHaveLength(1);
    expect(result.invalidCitations).toHaveLength(0);
  });

  it("rejects missing chunk id", () => {
    const result = validateCitations([{ url: "https://example.com/a", quote: "Başvuru" }], chunks);
    expect(result.validCitations).toHaveLength(0);
    expect(result.invalidCitations[0].reason).toContain("chunkId");
  });

  it("rejects url mismatch", () => {
    const result = validateCitations([{ chunkId: "chunk-1", url: "https://wrong.example.com", quote: "Başvuru" }], chunks);
    expect(result.validCitations).toHaveLength(0);
    expect(result.invalidCitations[0].reason).toContain("URL");
  });

  it("rejects quote that does not exist in chunk", () => {
    const result = validateCitations(
      [{ chunkId: "chunk-1", url: "https://example.com/a", quote: "Bu ifade içerikte yok" }],
      chunks
    );
    expect(result.validCitations).toHaveLength(0);
    expect(result.invalidCitations[0].reason).toContain("quote");
  });

  it("deduplicates repeated citations for same chunk", () => {
    const result = validateCitations(
      [
        { chunkId: "chunk-1", quote: "Başvuru süresi 30 gündür" },
        { chunkId: "chunk-1", quote: "Başvuru süresi 30 gündür" }
      ],
      chunks
    );
    expect(result.validCitations).toHaveLength(1);
  });

  it("builds fallback citations when validation fails", () => {
    const result = validateOrBuildCitations([{ chunkId: "missing", quote: "x" }], chunks);
    expect(result.validCitations.length).toBeGreaterThan(0);
    expect(result.usedFallback).toBe(true);
  });

  it("builds max-count fallback citations", () => {
    const result = buildFallbackCitations(chunks, 1);
    expect(result).toHaveLength(1);
    expect(result[0].chunkId).toBe("chunk-1");
  });
});

