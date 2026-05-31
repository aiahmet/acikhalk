import { evaluatePostGenerationRefusal, evaluatePreGenerationRefusal } from "@/lib/llm/refusal";

describe("refusal v2 pre-generation", () => {
  it("refuses when no relevant chunks", () => {
    const result = evaluatePreGenerationRefusal({
      question: "sgk başvuru",
      piiMatches: [],
      hasRelevantChunks: false,
      onlyInactiveMatches: false
    });
    expect(result.shouldRefuse).toBe(true);
  });

  it("refuses for inactive-only matches", () => {
    const result = evaluatePreGenerationRefusal({
      question: "sgk başvuru",
      piiMatches: [],
      hasRelevantChunks: false,
      onlyInactiveMatches: true
    });
    expect(result.shouldRefuse).toBe(true);
    expect(result.reason).toContain("outdated");
  });

  it("refuses personal eligibility questions", () => {
    const result = evaluatePreGenerationRefusal({
      question: "Bu destek için hak kazanır mıyım?",
      piiMatches: [],
      hasRelevantChunks: true,
      onlyInactiveMatches: false
    });
    expect(result.shouldRefuse).toBe(true);
  });

  it("refuses legal advice questions", () => {
    const result = evaluatePreGenerationRefusal({
      question: "Dava açmalı mıyım?",
      piiMatches: [],
      hasRelevantChunks: true,
      onlyInactiveMatches: false
    });
    expect(result.shouldRefuse).toBe(true);
  });

  it("allows normal grounded questions", () => {
    const result = evaluatePreGenerationRefusal({
      question: "SGK başvuru süresi nedir?",
      piiMatches: [],
      hasRelevantChunks: true,
      onlyInactiveMatches: false
    });
    expect(result.shouldRefuse).toBe(false);
  });
});

describe("refusal v2 post-generation", () => {
  it("refuses invalid json", () => {
    const result = evaluatePostGenerationRefusal({
      answer: "yanıt",
      jsonValid: false,
      validCitationCount: 2,
      citationValidationFailed: false
    });
    expect(result.shouldRefuse).toBe(true);
  });

  it("refuses missing citations", () => {
    const result = evaluatePostGenerationRefusal({
      answer: "yanıt",
      jsonValid: true,
      validCitationCount: 0,
      citationValidationFailed: false
    });
    expect(result.shouldRefuse).toBe(true);
  });

  it("refuses citation validation failures", () => {
    const result = evaluatePostGenerationRefusal({
      answer: "yanıt",
      jsonValid: true,
      validCitationCount: 1,
      citationValidationFailed: true
    });
    expect(result.shouldRefuse).toBe(true);
  });

  it("refuses outside-source language", () => {
    const result = evaluatePostGenerationRefusal({
      answer: "Muhtemelen böyle olur.",
      jsonValid: true,
      validCitationCount: 1,
      citationValidationFailed: false
    });
    expect(result.shouldRefuse).toBe(true);
  });

  it("passes when validations are clean", () => {
    const result = evaluatePostGenerationRefusal({
      answer: "Başvuru süresi 30 gündür.",
      jsonValid: true,
      validCitationCount: 2,
      citationValidationFailed: false
    });
    expect(result.shouldRefuse).toBe(false);
  });
});

