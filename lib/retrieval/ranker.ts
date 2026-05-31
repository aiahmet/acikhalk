import { retrievalConfig, RetrievalConfig } from "@/lib/retrieval/config";
import { RankedRetrievalChunk, RetrievalChunkCandidate, RetrievalSelectionResult } from "@/lib/retrieval/types";

const stopWords = new Set([
  "ve",
  "veya",
  "ile",
  "için",
  "ile",
  "bu",
  "şu",
  "da",
  "de",
  "mi",
  "mı",
  "mu",
  "mü",
  "the",
  "a",
  "an",
  "in",
  "on",
  "at",
  "for",
  "to",
  "of"
]);

function tokenize(value: string) {
  return value
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .map((token) => token.trim())
    .filter((token) => token.length >= 2 && !stopWords.has(token));
}

function uniqueTokens(tokens: string[]) {
  return [...new Set(tokens)];
}

function calculateKeywordScore(question: string, text: string) {
  const questionTokens = uniqueTokens(tokenize(question));
  if (questionTokens.length === 0) {
    return 0;
  }
  const textTokenSet = new Set(tokenize(text));
  const overlap = questionTokens.filter((token) => textTokenSet.has(token));
  return overlap.length / questionTokens.length;
}

function normalizeTextForDedupe(text: string) {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function estimateTokenCount(text: string) {
  const normalized = text.trim();
  if (!normalized) {
    return 0;
  }
  return normalized.split(/\s+/).length;
}

function diversifyBySource(items: RankedRetrievalChunk[], topK: number, maxChunksPerSource: number) {
  const bySource = new Map<string, RankedRetrievalChunk[]>();
  for (const item of items) {
    const key = item.sourceId;
    const bucket = bySource.get(key) ?? [];
    bucket.push(item);
    bySource.set(key, bucket);
  }
  const sourceKeys = [...bySource.keys()];
  const sourceCounts = new Map<string, number>();
  const selected: RankedRetrievalChunk[] = [];

  let addedInRound = true;
  while (selected.length < topK && addedInRound) {
    addedInRound = false;
    for (const sourceId of sourceKeys) {
      if (selected.length >= topK) {
        break;
      }
      const picked = sourceCounts.get(sourceId) ?? 0;
      if (picked >= maxChunksPerSource) {
        continue;
      }
      const bucket = bySource.get(sourceId) ?? [];
      const next = bucket.shift();
      if (!next) {
        continue;
      }
      selected.push(next);
      sourceCounts.set(sourceId, picked + 1);
      addedInRound = true;
    }
  }

  return selected;
}

export function selectRetrievalChunks(
  question: string,
  candidates: RetrievalChunkCandidate[],
  inputConfig: Partial<RetrievalConfig> = {}
): RetrievalSelectionResult {
  const config: RetrievalConfig = {
    ...retrievalConfig,
    ...inputConfig
  };

  const activeChunks = candidates.filter((candidate) => candidate.chunkStatus === "active");
  const activeDocumentChunks = activeChunks.filter((candidate) => candidate.documentStatus === "active");
  const onlyInactiveMatches = activeChunks.length > 0 && activeDocumentChunks.length === 0;
  const basePool = config.requireActiveDocuments ? activeDocumentChunks : activeChunks;

  const scored: RankedRetrievalChunk[] = basePool
    .map((candidate) => {
      const keywordScore = calculateKeywordScore(question, candidate.text);
      const score = Math.min(1, candidate.vectorScore * 0.8 + keywordScore * 0.2);
      return {
        ...candidate,
        keywordScore,
        score
      };
    })
    .sort((a, b) => b.score - a.score);

  const thresholdMatches = scored.filter((candidate) => candidate.score >= config.minScore);
  const fallbackMatches = scored.filter((candidate) => candidate.keywordScore >= config.keywordFallbackScore);
  const selectedPool = thresholdMatches.length > 0 ? thresholdMatches : fallbackMatches;

  const dedupeSet = new Set<string>();
  const deduped: RankedRetrievalChunk[] = [];
  for (const item of selectedPool) {
    const signature = normalizeTextForDedupe(item.text).slice(0, 240);
    if (dedupeSet.has(signature)) {
      continue;
    }
    dedupeSet.add(signature);
    deduped.push(item);
  }

  const docCounts = new Map<string, number>();
  const perDocumentBounded: RankedRetrievalChunk[] = [];
  for (const item of deduped) {
    const count = docCounts.get(item.documentId) ?? 0;
    if (count >= config.maxChunksPerDocument) {
      continue;
    }
    docCounts.set(item.documentId, count + 1);
    perDocumentBounded.push(item);
  }

  const diversified = diversifyBySource(perDocumentBounded, config.topK * 2, config.maxChunksPerSource);

  const contextBounded: RankedRetrievalChunk[] = [];
  let tokenBudget = 0;
  for (const item of diversified) {
    const tokenCount = item.tokenCount > 0 ? item.tokenCount : estimateTokenCount(item.text);
    if (tokenCount <= 0) {
      continue;
    }
    if (tokenBudget + tokenCount > config.maxContextTokens) {
      continue;
    }
    contextBounded.push(item);
    tokenBudget += tokenCount;
    if (contextBounded.length >= config.topK) {
      break;
    }
  }

  const refusalReason =
    contextBounded.length > 0
      ? undefined
      : onlyInactiveMatches
        ? "Sadece outdated/disabled veya aktif olmayan belge eşleşmeleri bulundu."
        : "Eşik üstünde yeterli aktif kaynak parçası bulunamadı.";

  return {
    chunks: contextBounded,
    config,
    onlyInactiveMatches,
    debug: {
      question,
      retrievedChunks: contextBounded.map((item) => ({
        chunkId: item.chunkId,
        title: item.title,
        url: item.url,
        score: Number(item.score.toFixed(3)),
        chunkIndex: item.chunkIndex,
        preview: item.text.slice(0, 220)
      })),
      shouldAnswer: contextBounded.length > 0,
      refusalReason
    }
  };
}

