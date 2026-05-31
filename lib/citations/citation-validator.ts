export interface RetrievedCitationChunk {
  chunkId: string;
  documentId: string;
  title: string;
  institution: string;
  url: string;
  text: string;
  fetchedAt: number;
}

export interface ModelCitationInput {
  chunkId?: string;
  title?: string;
  institution?: string;
  url?: string;
  quote?: string;
}

export interface ValidatedCitation {
  chunkId: string;
  documentId: string;
  title: string;
  institution: string;
  url: string;
  quote: string;
  fetchedAt: number;
}

export interface CitationValidationFailure {
  citation: ModelCitationInput;
  reason: string;
}

export interface CitationValidationResult {
  validCitations: ValidatedCitation[];
  invalidCitations: CitationValidationFailure[];
}

function normalizeText(value: string) {
  return value
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function quoteExistsInChunk(quote: string, chunkText: string) {
  if (!quote.trim()) {
    return false;
  }
  const normalizedQuote = normalizeText(quote);
  const normalizedChunk = normalizeText(chunkText);
  return normalizedChunk.includes(normalizedQuote);
}

function pickCanonicalQuote(inputQuote: string | undefined, chunkText: string) {
  if (inputQuote && quoteExistsInChunk(inputQuote, chunkText)) {
    return inputQuote.trim().slice(0, 320);
  }
  return chunkText.trim().slice(0, 320);
}

export function validateCitations(
  citations: ModelCitationInput[],
  retrievedChunks: RetrievedCitationChunk[]
): CitationValidationResult {
  const byChunkId = new Map(retrievedChunks.map((chunk) => [chunk.chunkId, chunk]));
  const validCitations: ValidatedCitation[] = [];
  const invalidCitations: CitationValidationFailure[] = [];
  const seenChunkIds = new Set<string>();

  for (const citation of citations) {
    const chunkId = citation.chunkId;
    if (!chunkId) {
      invalidCitations.push({
        citation,
        reason: "citation chunkId alanı zorunludur."
      });
      continue;
    }

    const chunk = byChunkId.get(chunkId);
    if (!chunk) {
      invalidCitations.push({
        citation,
        reason: "citation chunkId retrieval context içinde bulunamadı."
      });
      continue;
    }

    if (citation.url && citation.url.trim() !== chunk.url) {
      invalidCitations.push({
        citation,
        reason: "citation URL retrieval context ile eşleşmiyor."
      });
      continue;
    }

    if (citation.quote && !quoteExistsInChunk(citation.quote, chunk.text)) {
      invalidCitations.push({
        citation,
        reason: "citation quote chunk metni içinde bulunamadı."
      });
      continue;
    }

    if (seenChunkIds.has(chunk.chunkId)) {
      continue;
    }
    seenChunkIds.add(chunk.chunkId);

    validCitations.push({
      chunkId: chunk.chunkId,
      documentId: chunk.documentId,
      title: chunk.title,
      institution: chunk.institution,
      url: chunk.url,
      quote: pickCanonicalQuote(citation.quote, chunk.text),
      fetchedAt: chunk.fetchedAt
    });
  }

  return {
    validCitations,
    invalidCitations
  };
}

export function buildFallbackCitations(retrievedChunks: RetrievedCitationChunk[], maxCount = 3): ValidatedCitation[] {
  const byChunkId = new Set<string>();
  const citations: ValidatedCitation[] = [];

  for (const chunk of retrievedChunks) {
    if (byChunkId.has(chunk.chunkId)) {
      continue;
    }
    byChunkId.add(chunk.chunkId);
    citations.push({
      chunkId: chunk.chunkId,
      documentId: chunk.documentId,
      title: chunk.title,
      institution: chunk.institution,
      url: chunk.url,
      quote: chunk.text.slice(0, 320),
      fetchedAt: chunk.fetchedAt
    });
    if (citations.length >= maxCount) {
      break;
    }
  }

  return citations;
}

export function validateOrBuildCitations(citations: ModelCitationInput[], retrievedChunks: RetrievedCitationChunk[]) {
  const validation = validateCitations(citations, retrievedChunks);
  if (validation.validCitations.length > 0) {
    return {
      ...validation,
      usedFallback: false
    };
  }
  return {
    validCitations: buildFallbackCitations(retrievedChunks),
    invalidCitations: validation.invalidCitations,
    usedFallback: true
  };
}

