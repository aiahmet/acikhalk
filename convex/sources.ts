import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { requireAdmin, requireIdentity } from "./lib/auth";

export const listSources = query({
  args: {
    includeDisabled: v.optional(v.boolean())
  },
  handler: async (ctx, args) => {
    await requireIdentity(ctx);
    if (args.includeDisabled) {
      return await ctx.db.query("sources").order("desc").collect();
    }
    return await ctx.db
      .query("sources")
      .withIndex("by_status", (q) => q.eq("status", "active"))
      .order("desc")
      .collect();
  }
});

export const createSource = mutation({
  args: {
    name: v.string(),
    institution: v.string(),
    baseUrl: v.string()
  },
  returns: v.id("sources"),
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    return await ctx.db.insert("sources", {
      ...args,
      status: "active",
      createdAt: Date.now()
    });
  }
});

export const setSourceStatus = mutation({
  args: {
    sourceId: v.id("sources"),
    status: v.union(v.literal("active"), v.literal("disabled"))
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const documents = await ctx.db
      .query("documents")
      .withIndex("by_sourceId", (q) => q.eq("sourceId", args.sourceId))
      .collect();

    await ctx.db.patch(args.sourceId, {
      status: args.status,
      lastCheckedAt: Date.now()
    });

    if (args.status === "disabled") {
      for (const document of documents) {
        await ctx.db.patch(document._id, {
          status: "disabled",
          updatedAt: Date.now()
        });
        const chunks = await ctx.db
          .query("documentChunks")
          .withIndex("by_documentId", (q) => q.eq("documentId", document._id))
          .collect();
        for (const chunk of chunks) {
          await ctx.db.patch(chunk._id, {
            status: "disabled"
          });
        }
      }
    }

    return null;
  }
});

export const listSourceStats = query({
  args: {},
  handler: async (ctx) => {
    await requireIdentity(ctx);
    const sources = await ctx.db.query("sources").collect();
    const documents = await ctx.db.query("documents").collect();
    const chunks = await ctx.db.query("documentChunks").collect();

    return sources.map((source) => ({
      ...source,
      documentCount: documents.filter((document) => document.sourceId === source._id).length,
      activeDocumentCount: documents.filter((document) => document.sourceId === source._id && document.status === "active").length,
      chunkCount: chunks.filter((chunk) => chunk.sourceId === source._id).length
    }));
  }
});
