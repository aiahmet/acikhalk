import { action, internalQuery } from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";
import { createEmbedding } from "../lib/embeddings/openrouter-embeddings";
import { requireIdentity } from "./lib/auth";
import { retrievalConfig } from "../lib/retrieval/config";
import { selectRetrievalChunks } from "../lib/retrieval/ranker";

export const getActiveSourceIds = internalQuery({
  args: {},
  returns: v.array(v.id("sources")),
  handler: async (ctx) => {
    const sources = await ctx.db
      .query("sources")
      .withIndex("by_status", (q) => q.eq("status", "active"))
      .collect();
    return sources.map((source) => source._id);
  }
});

export const hydrateChunkCandidates = internalQuery({
  args: {
    chunkIds: v.array(v.id("documentChunks"))
  },
  handler: async (ctx, args) => {
    const chunks = await Promise.all(args.chunkIds.map((id) => ctx.db.get(id)));
    const existingChunks = chunks.filter((chunk) => chunk !== null);
    const documents = await Promise.all(existingChunks.map((chunk) => ctx.db.get(chunk.documentId)));
    const documentMap = new Map(documents.filter((doc) => doc !== null).map((doc) => [doc._id.toString(), doc]));

    return existingChunks.map((chunk) => ({
      chunkId: chunk._id,
      documentId: chunk.documentId,
      sourceId: chunk.sourceId,
      title: chunk.title,
      institution: chunk.institution,
      url: chunk.url,
      text: chunk.text,
      chunkIndex: chunk.chunkIndex,
      tokenCount: chunk.tokenCount,
      fetchedAt: chunk.fetchedAt,
      chunkStatus: chunk.status,
      documentStatus: documentMap.get(chunk.documentId.toString())?.status ?? "disabled"
    }));
  }
});

export const listKeywordFallbackCandidates = internalQuery({
  args: {
    limit: v.number()
  },
  handler: async (ctx, args) => {
    const chunks = await ctx.db
      .query("documentChunks")
      .withIndex("by_status", (q) => q.eq("status", "active"))
      .take(Math.max(20, Math.min(args.limit, 500)));
    const documents = await Promise.all(chunks.map((chunk) => ctx.db.get(chunk.documentId)));
    const documentMap = new Map(documents.filter((doc) => doc !== null).map((doc) => [doc._id.toString(), doc]));

    return chunks.map((chunk) => ({
      chunkId: chunk._id,
      documentId: chunk.documentId,
      sourceId: chunk.sourceId,
      title: chunk.title,
      institution: chunk.institution,
      url: chunk.url,
      text: chunk.text,
      chunkIndex: chunk.chunkIndex,
      tokenCount: chunk.tokenCount,
      fetchedAt: chunk.fetchedAt,
      chunkStatus: chunk.status,
      documentStatus: documentMap.get(chunk.documentId.toString())?.status ?? "disabled"
    }));
  }
});

export const searchRelevantChunks = action({
  args: {
    question: v.string(),
    limit: v.optional(v.number()),
    scoreThreshold: v.optional(v.number())
  },
  handler: async (ctx, args) => {
    await requireIdentity(ctx);
    const embedding = await createEmbedding(args.question);
    const limit = Math.max(6, Math.min(args.limit ?? 16, 40));
    const vectorHits = await ctx.vectorSearch("documentChunks", "by_embedding", {
      vector: embedding,
      limit
    });

    const hydrated = await ctx.runQuery(internal.retrieval.hydrateChunkCandidates, {
      chunkIds: vectorHits.map((item) => item._id)
    });
    const hydratedMap = new Map<string, any>(hydrated.map((item: any) => [item.chunkId.toString(), item]));

    const vectorCandidates = vectorHits
      .map((hit) => {
        const chunk = hydratedMap.get(hit._id.toString());
        if (!chunk) {
          return null;
        }
        return {
          ...chunk,
          chunkId: chunk.chunkId.toString(),
          documentId: chunk.documentId.toString(),
          sourceId: chunk.sourceId.toString(),
          vectorScore: hit._score
        };
      })
      .filter((item) => item !== null);

    const fallbackCandidates = await ctx.runQuery(internal.retrieval.listKeywordFallbackCandidates, {
      limit: 220
    });
    const activeSourceIds = await ctx.runQuery(internal.retrieval.getActiveSourceIds, {});
    const activeSet = new Set(activeSourceIds.map((sourceId: any) => sourceId.toString()));

    const merged = new Map<string, any>();
    for (const candidate of [...vectorCandidates, ...fallbackCandidates]) {
      if (!activeSet.has(candidate.sourceId.toString())) {
        continue;
      }
      const key = candidate.chunkId.toString();
      if (!merged.has(key)) {
        merged.set(key, {
          ...candidate,
          chunkId: candidate.chunkId.toString(),
          documentId: candidate.documentId.toString(),
          sourceId: candidate.sourceId.toString(),
          vectorScore: candidate.vectorScore ?? 0
        });
        continue;
      }
      const existing = merged.get(key);
      if ((candidate.vectorScore ?? 0) > existing.vectorScore) {
        merged.set(key, {
          ...existing,
          vectorScore: candidate.vectorScore
        });
      }
    }

    const selection = selectRetrievalChunks(args.question, [...merged.values()], {
      topK: args.limit ?? retrievalConfig.topK,
      minScore: args.scoreThreshold ?? retrievalConfig.minScore
    });

    return {
      ...selection.debug,
      retrievedChunks: selection.chunks.map((chunk: any) => ({
        chunkId: chunk.chunkId,
        documentId: chunk.documentId,
        sourceId: chunk.sourceId,
        title: chunk.title,
        institution: chunk.institution,
        url: chunk.url,
        quote: chunk.text,
        fetchedAt: chunk.fetchedAt,
        score: chunk.score,
        chunkIndex: chunk.chunkIndex,
        tokenCount: chunk.tokenCount
      })),
      config: selection.config,
      onlyInactiveMatches: selection.onlyInactiveMatches
    };
  }
});
