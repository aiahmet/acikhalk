import { action, internalMutation, internalQuery, mutation, query } from "./_generated/server";
import { api, internal } from "./_generated/api";
import { v } from "convex/values";
import { requireAdmin } from "./lib/auth";
import { chunkText } from "../lib/chunking/chunk-text";
import { createEmbedding } from "../lib/embeddings/openrouter-embeddings";
import { fetchAndExtractUrl, normalizeExtractedContent } from "../lib/ingestion/extract-content";
import { sha256 } from "./lib/hash";

const ingestionStates = v.union(
  v.literal("pending"),
  v.literal("fetching"),
  v.literal("extracting"),
  v.literal("chunking"),
  v.literal("embedding"),
  v.literal("completed"),
  v.literal("failed")
);

async function insertIngestionJob(ctx: any, documentId: any, sourceId: any) {
  const jobId = await ctx.db.insert("ingestionJobs", {
    documentId,
    sourceId,
    status: "pending",
    createdAt: Date.now()
  });
  await ctx.db.patch(documentId, {
    ingestionState: "pending",
    ingestionError: undefined,
    updatedAt: Date.now()
  });
  await ctx.db.insert("ingestionLogs", {
    documentId,
    sourceId,
    status: "pending",
    message: "Ingestion işi oluşturuldu.",
    createdAt: Date.now()
  });
  return jobId;
}

export const createIngestionJob = mutation({
  args: {
    documentId: v.id("documents")
  },
  returns: v.id("ingestionJobs"),
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const document = await ctx.db.get(args.documentId);
    if (!document) {
      throw new Error("Doküman bulunamadı.");
    }
    return await insertIngestionJob(ctx, args.documentId, document.sourceId);
  }
});

export const createIngestionJobInternal = internalMutation({
  args: {
    documentId: v.id("documents"),
    sourceId: v.id("sources")
  },
  returns: v.id("ingestionJobs"),
  handler: async (ctx, args) => {
    return await insertIngestionJob(ctx, args.documentId, args.sourceId);
  }
});

export const listIngestionJobs = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return await ctx.db.query("ingestionJobs").order("desc").take(100);
  }
});

export const listIngestionLogs = query({
  args: {
    documentId: v.optional(v.id("documents"))
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    if (args.documentId) {
      return await ctx.db
        .query("ingestionLogs")
        .withIndex("by_documentId", (q) => q.eq("documentId", args.documentId!))
        .order("desc")
        .take(100);
    }
    return await ctx.db.query("ingestionLogs").order("desc").take(200);
  }
});

export const getDocumentForIngestion = internalQuery({
  args: {
    documentId: v.id("documents")
  },
  returns: v.union(
    v.null(),
    v.object({
      documentId: v.id("documents"),
      sourceId: v.id("sources"),
      title: v.string(),
      institution: v.string(),
      url: v.string(),
      content: v.string(),
      contentHash: v.string(),
      status: v.union(
        v.literal("draft"),
        v.literal("reviewed"),
        v.literal("active"),
        v.literal("outdated"),
        v.literal("disabled")
      ),
      fetchedAt: v.number()
    })
  ),
  handler: async (ctx, args) => {
    const document = await ctx.db.get(args.documentId);
    if (!document) {
      return null;
    }
    return {
      documentId: document._id,
      sourceId: document.sourceId,
      title: document.title,
      institution: document.institution,
      url: document.url,
      content: document.content,
      contentHash: document.contentHash,
      status: document.status,
      fetchedAt: document.fetchedAt
    };
  }
});

export const setIngestionStatusInternal = internalMutation({
  args: {
    documentId: v.id("documents"),
    status: ingestionStates,
    error: v.optional(v.string()),
    message: v.optional(v.string())
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const document = await ctx.db.get(args.documentId);
    if (!document) {
      return null;
    }
    const latestJob = await ctx.db
      .query("ingestionJobs")
      .withIndex("by_documentId", (q) => q.eq("documentId", args.documentId))
      .order("desc")
      .first();
    if (latestJob) {
      await ctx.db.patch(latestJob._id, {
        status: args.status,
        error: args.error,
        finishedAt: args.status === "completed" || args.status === "failed" ? Date.now() : undefined
      });
    }
    await ctx.db.patch(args.documentId, {
      ingestionState: args.status,
      ingestionError: args.error,
      updatedAt: Date.now()
    });
    await ctx.db.insert("ingestionLogs", {
      documentId: document._id,
      sourceId: document.sourceId,
      status: args.status,
      message: args.message ?? (args.error ? args.error : `Durum güncellendi: ${args.status}`),
      createdAt: Date.now()
    });
    return null;
  }
});

export const createDocumentFromUrlInternal = internalMutation({
  args: {
    sourceId: v.id("sources"),
    title: v.string(),
    url: v.string(),
    rawContent: v.string(),
    content: v.string(),
    publishedAt: v.optional(v.number())
  },
  returns: v.id("documents"),
  handler: async (ctx, args) => {
    const source = await ctx.db.get(args.sourceId);
    if (!source) {
      throw new Error("Kaynak bulunamadı.");
    }
    const contentHash = sha256(args.content);
    const duplicate = await ctx.db
      .query("documents")
      .withIndex("by_contentHash", (q) => q.eq("contentHash", contentHash))
      .first();
    if (duplicate) {
      throw new Error("Aynı içerik daha önce eklenmiş. Çift ingestion engellendi.");
    }
    const now = Date.now();
    return await ctx.db.insert("documents", {
      sourceId: args.sourceId,
      title: args.title,
      institution: source.institution,
      url: args.url,
      rawContent: args.rawContent,
      content: args.content,
      contentHash,
      fetchedAt: now,
      publishedAt: args.publishedAt,
      reviewedAt: undefined,
      status: "draft",
      extractionMethod: "url",
      ingestionState: "pending",
      ingestionError: undefined,
      lastChangedAt: undefined,
      createdAt: now,
      updatedAt: now
    });
  }
});

export const replaceDocumentChunks = internalMutation({
  args: {
    documentId: v.id("documents"),
    chunks: v.array(
      v.object({
        sourceId: v.id("sources"),
        title: v.string(),
        institution: v.string(),
        url: v.string(),
        text: v.string(),
        embedding: v.array(v.float64()),
        chunkIndex: v.number(),
        tokenCount: v.number(),
        contentHash: v.string(),
        fetchedAt: v.number(),
        status: v.union(v.literal("active"), v.literal("disabled"))
      })
    )
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const existingChunks = await ctx.db
      .query("documentChunks")
      .withIndex("by_documentId", (q) => q.eq("documentId", args.documentId))
      .collect();
    for (const chunk of existingChunks) {
      await ctx.db.delete(chunk._id);
    }
    for (const chunk of args.chunks) {
      await ctx.db.insert("documentChunks", {
        documentId: args.documentId,
        ...chunk
      });
    }
    return null;
  }
});

export const ingestDocument = action({
  args: {
    documentId: v.id("documents")
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const start = Date.now();
    await ctx.runMutation(internal.ingestion.setIngestionStatusInternal, {
      documentId: args.documentId,
      status: "chunking",
      message: "Chunking başladı."
    });
    try {
      const document = await ctx.runQuery(internal.ingestion.getDocumentForIngestion, {
        documentId: args.documentId
      });
      if (!document) {
        throw new Error("Doküman ingestion için bulunamadı.");
      }

      const chunks = chunkText(document.content, {
        chunkSize: 700,
        overlap: 120
      });

      if (chunks.length === 0) {
        throw new Error("İçerik chunk üretmedi.");
      }

      await ctx.runMutation(internal.ingestion.setIngestionStatusInternal, {
        documentId: args.documentId,
        status: "embedding",
        message: `${chunks.length} chunk için embedding hazırlanıyor.`
      });

      const embeddedChunks: Array<any> = [];
      for (let i = 0; i < chunks.length; i += 1) {
        const chunk = chunks[i];
        const embedding = await createEmbedding(chunk.text);
        embeddedChunks.push({
          sourceId: document.sourceId,
          title: document.title,
          institution: document.institution,
          url: document.url,
          text: chunk.text,
          embedding,
          chunkIndex: i,
          tokenCount: chunk.tokenCount,
          contentHash: sha256(chunk.text),
          fetchedAt: document.fetchedAt,
          status: document.status === "disabled" ? "disabled" : "active"
        });
      }

      await ctx.runMutation(internal.ingestion.replaceDocumentChunks, {
        documentId: args.documentId,
        chunks: embeddedChunks
      });

      await ctx.runMutation(internal.ingestion.setIngestionStatusInternal, {
        documentId: args.documentId,
        status: "completed",
        message: `Ingestion tamamlandı. ${embeddedChunks.length} chunk işlendi.`
      });

      return {
        success: true,
        chunkCount: embeddedChunks.length
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : "Bilinmeyen ingestion hatası";
      await ctx.runMutation(internal.ingestion.setIngestionStatusInternal, {
        documentId: args.documentId,
        status: "failed",
        error: message
      });
      await ctx.runMutation(internal.observability.logEvent, {
        kind: "ingestion_failure",
        latencyMs: Date.now() - start
      });
      return {
        success: false,
        chunkCount: 0,
        error: message
      };
    }
  }
});

export const ingestDocumentFromUrl = action({
  args: {
    sourceId: v.id("sources"),
    title: v.string(),
    url: v.string(),
    publishedAt: v.optional(v.number())
  },
  handler: async (ctx, args): Promise<any> => {
    await requireAdmin(ctx);
    try {
      const extracted = await fetchAndExtractUrl(args.url);
      const documentId = await ctx.runMutation(internal.ingestion.createDocumentFromUrlInternal, {
        sourceId: args.sourceId,
        title: args.title,
        url: args.url,
        rawContent: extracted.rawContent,
        content: normalizeExtractedContent(extracted.cleanedContent),
        publishedAt: args.publishedAt
      });
      await ctx.runMutation(internal.ingestion.createIngestionJobInternal, { documentId, sourceId: args.sourceId });
      const result = await ctx.runAction(api.ingestion.ingestDocument, { documentId });
      return {
        documentId,
        ...result
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : "URL ingestion başarısız.";
      return {
        success: false,
        chunkCount: 0,
        error: message
      };
    }
  }
});

export const reingestDocumentFromUrl = action({
  args: {
    documentId: v.id("documents")
  },
  handler: async (ctx, args): Promise<any> => {
    await requireAdmin(ctx);
    const document = await ctx.runQuery(internal.ingestion.getDocumentForIngestion, {
      documentId: args.documentId
    });
    if (!document) {
      throw new Error("Doküman bulunamadı.");
    }

    await ctx.runMutation(internal.ingestion.setIngestionStatusInternal, {
      documentId: args.documentId,
      status: "fetching",
      message: "URL içeriği yeniden çekiliyor."
    });

    const extracted = await fetchAndExtractUrl(document.url);
    await ctx.runMutation(internal.documents.upsertDocumentContentInternal, {
      documentId: args.documentId,
      content: normalizeExtractedContent(extracted.cleanedContent),
      rawContent: extracted.rawContent,
      fetchedAt: Date.now(),
      extractionMethod: extracted.extractionMethod,
      ingestionState: "extracting",
      ingestionError: undefined
    });
    await ctx.runMutation(internal.ingestion.createIngestionJobInternal, {
      documentId: args.documentId,
      sourceId: document.sourceId
    });
    return await ctx.runAction(api.ingestion.ingestDocument, {
      documentId: args.documentId
    });
  }
});
