import { action, internalMutation, mutation, query } from "./_generated/server";
import { api, internal } from "./_generated/api";
import { v } from "convex/values";
import { requireAdmin, requireIdentity } from "./lib/auth";
import { sha256 } from "./lib/hash";

const lifecycleTransitions: Record<string, string[]> = {
  draft: ["reviewed", "disabled"],
  reviewed: ["active", "disabled"],
  active: ["outdated", "disabled"],
  outdated: ["active", "disabled"],
  disabled: ["draft", "reviewed", "active", "outdated"]
};

function assertTransitionAllowed(fromStatus: string, toStatus: string) {
  if (fromStatus === toStatus) {
    return;
  }
  const allowed = lifecycleTransitions[fromStatus] ?? [];
  if (!allowed.includes(toStatus)) {
    throw new Error(`Durum geçişine izin verilmiyor: ${fromStatus} -> ${toStatus}`);
  }
}

export const listDocuments = query({
  args: {
    sourceId: v.optional(v.id("sources")),
    status: v.optional(
      v.union(v.literal("draft"), v.literal("reviewed"), v.literal("active"), v.literal("outdated"), v.literal("disabled"))
    )
  },
  handler: async (ctx, args) => {
    await requireIdentity(ctx);
    let documents = args.sourceId
      ? await ctx.db
          .query("documents")
          .withIndex("by_sourceId", (q) => q.eq("sourceId", args.sourceId!))
          .order("desc")
          .collect()
      : await ctx.db.query("documents").order("desc").collect();

    if (args.status) {
      documents = documents.filter((document) => document.status === args.status);
    }

    return documents;
  }
});

export const getDocumentDetails = query({
  args: {
    documentId: v.id("documents")
  },
  handler: async (ctx, args) => {
    await requireIdentity(ctx);
    const document = await ctx.db.get(args.documentId);
    if (!document) {
      return null;
    }
    const chunks = await ctx.db
      .query("documentChunks")
      .withIndex("by_documentId", (q) => q.eq("documentId", args.documentId))
      .collect();
    const jobs = await ctx.db
      .query("ingestionJobs")
      .withIndex("by_documentId", (q) => q.eq("documentId", args.documentId))
      .order("desc")
      .take(5);
    return {
      document,
      chunkCount: chunks.length,
      activeChunkCount: chunks.filter((chunk) => chunk.status === "active").length,
      latestJobs: jobs
    };
  }
});

export const listDocumentChunks = query({
  args: {
    documentId: v.id("documents")
  },
  handler: async (ctx, args) => {
    await requireIdentity(ctx);
    return await ctx.db
      .query("documentChunks")
      .withIndex("by_documentId", (q) => q.eq("documentId", args.documentId))
      .collect();
  }
});

export const createDocument = mutation({
  args: {
    sourceId: v.id("sources"),
    title: v.string(),
    url: v.string(),
    content: v.string(),
    rawContent: v.optional(v.string()),
    publishedAt: v.optional(v.number()),
    extractionMethod: v.optional(v.union(v.literal("manual"), v.literal("url"), v.literal("pdf"))),
    status: v.optional(
      v.union(v.literal("draft"), v.literal("reviewed"), v.literal("active"), v.literal("outdated"), v.literal("disabled"))
    )
  },
  returns: v.id("documents"),
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const source = await ctx.db.get(args.sourceId);
    if (!source) {
      throw new Error("Kaynak bulunamadı.");
    }

    const contentHash = sha256(args.content);
    const existing = await ctx.db
      .query("documents")
      .withIndex("by_contentHash", (q) => q.eq("contentHash", contentHash))
      .first();
    if (existing) {
      throw new Error("Aynı içerik hash değeriyle mevcut bir doküman bulundu. Çift kayıt engellendi.");
    }

    const now = Date.now();
    return await ctx.db.insert("documents", {
      sourceId: args.sourceId,
      title: args.title,
      institution: source.institution,
      url: args.url,
      rawContent: args.rawContent ?? args.content,
      content: args.content,
      contentHash,
      fetchedAt: now,
      publishedAt: args.publishedAt,
      reviewedAt: undefined,
      status: args.status ?? "draft",
      extractionMethod: args.extractionMethod ?? "manual",
      ingestionState: "pending",
      ingestionError: undefined,
      lastChangedAt: undefined,
      createdAt: now,
      updatedAt: now
    });
  }
});

export const updateDocumentStatus = mutation({
  args: {
    documentId: v.id("documents"),
    status: v.union(v.literal("draft"), v.literal("reviewed"), v.literal("active"), v.literal("outdated"), v.literal("disabled"))
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const document = await ctx.db.get(args.documentId);
    if (!document) {
      throw new Error("Doküman bulunamadı.");
    }
    assertTransitionAllowed(document.status, args.status);
    const nextPatch: Record<string, any> = {
      status: args.status,
      updatedAt: Date.now()
    };
    if (args.status === "reviewed") {
      nextPatch.reviewedAt = Date.now();
    }
    await ctx.db.patch(args.documentId, nextPatch);

    if (args.status !== "active") {
      const chunks = await ctx.db
        .query("documentChunks")
        .withIndex("by_documentId", (q) => q.eq("documentId", args.documentId))
        .collect();
      for (const chunk of chunks) {
        await ctx.db.patch(chunk._id, {
          status: args.status === "disabled" ? "disabled" : chunk.status
        });
      }
    }
    return null;
  }
});

export const upsertDocumentContentInternal = internalMutation({
  args: {
    documentId: v.id("documents"),
    title: v.optional(v.string()),
    url: v.optional(v.string()),
    rawContent: v.optional(v.string()),
    content: v.string(),
    fetchedAt: v.number(),
    extractionMethod: v.union(v.literal("manual"), v.literal("url"), v.literal("pdf")),
    ingestionState: v.union(
      v.literal("pending"),
      v.literal("fetching"),
      v.literal("extracting"),
      v.literal("chunking"),
      v.literal("embedding"),
      v.literal("completed"),
      v.literal("failed")
    ),
    ingestionError: v.optional(v.string())
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const document = await ctx.db.get(args.documentId);
    if (!document) {
      throw new Error("Doküman bulunamadı.");
    }
    await ctx.db.patch(args.documentId, {
      title: args.title ?? document.title,
      url: args.url ?? document.url,
      rawContent: args.rawContent ?? document.rawContent,
      content: args.content,
      contentHash: sha256(args.content),
      fetchedAt: args.fetchedAt,
      extractionMethod: args.extractionMethod,
      ingestionState: args.ingestionState,
      ingestionError: args.ingestionError,
      updatedAt: Date.now()
    });
    return null;
  }
});

export const runDocumentRetrievalTest = action({
  args: {
    documentId: v.id("documents"),
    question: v.string()
  },
  handler: async (ctx, args): Promise<any> => {
    await requireAdmin(ctx);
    const result = await ctx.runAction(api.retrieval.searchRelevantChunks, {
      question: args.question,
      limit: 12
    });
    const related = result.retrievedChunks.filter((item: any) => item.documentId === args.documentId);
    return {
      question: args.question,
      totalRetrieved: result.retrievedChunks.length,
      related,
      found: related.length > 0
    };
  }
});
