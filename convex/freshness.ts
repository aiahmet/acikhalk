import { action, internalMutation, internalQuery, query } from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";
import { requireAdmin } from "./lib/auth";
import { fetchAndExtractUrl } from "../lib/ingestion/extract-content";
import { sha256 } from "./lib/hash";

export const listRecentChecks = query({
  args: {
    sourceId: v.optional(v.id("sources"))
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const checks = args.sourceId
      ? await ctx.db
          .query("sourceChecks")
          .withIndex("by_sourceId", (q) => q.eq("sourceId", args.sourceId!))
          .order("desc")
          .take(100)
      : await ctx.db.query("sourceChecks").order("desc").take(150);
    return checks;
  }
});

export const getDocumentsForFreshness = internalQuery({
  args: {
    sourceId: v.optional(v.id("sources")),
    documentId: v.optional(v.id("documents"))
  },
  handler: async (ctx, args) => {
    let docs: Array<any> = [];
    if (args.documentId) {
      const doc = await ctx.db.get(args.documentId);
      docs = doc ? [doc] : [];
    } else if (args.sourceId) {
      docs = await ctx.db
        .query("documents")
        .withIndex("by_sourceId", (q) => q.eq("sourceId", args.sourceId!))
        .collect();
    } else {
      docs = await ctx.db.query("documents").collect();
    }
    return docs.filter((doc) => doc.status !== "disabled");
  }
});

export const upsertFreshnessOutcome = internalMutation({
  args: {
    sourceId: v.id("sources"),
    documentId: v.id("documents"),
    url: v.string(),
    status: v.union(v.literal("ok"), v.literal("changed"), v.literal("failed"), v.literal("removed")),
    oldHash: v.optional(v.string()),
    newHash: v.optional(v.string()),
    error: v.optional(v.string()),
    fetchedAt: v.optional(v.number()),
    content: v.optional(v.string()),
    rawContent: v.optional(v.string())
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    await ctx.db.insert("sourceChecks", {
      sourceId: args.sourceId,
      documentId: args.documentId,
      url: args.url,
      checkedAt: Date.now(),
      status: args.status,
      oldHash: args.oldHash,
      newHash: args.newHash,
      error: args.error
    });

    const source = await ctx.db.get(args.sourceId);
    if (source) {
      await ctx.db.patch(source._id, {
        lastCheckedAt: Date.now()
      });
    }

    if (args.status === "changed") {
      await ctx.db.patch(args.documentId, {
        status: "outdated",
        lastChangedAt: Date.now(),
        contentHash: args.newHash,
        fetchedAt: args.fetchedAt ?? Date.now(),
        content: args.content,
        rawContent: args.rawContent,
        ingestionState: "pending",
        ingestionError: undefined,
        updatedAt: Date.now()
      });
    }
    if (args.status === "removed") {
      await ctx.db.patch(args.documentId, {
        status: "outdated",
        ingestionError: "Kaynak URL kaldırılmış veya erişilemiyor.",
        updatedAt: Date.now()
      });
    }

    return null;
  }
});

export const runFreshnessCheck = action({
  args: {
    sourceId: v.optional(v.id("sources")),
    documentId: v.optional(v.id("documents"))
  },
  handler: async (ctx, args): Promise<any> => {
    await requireAdmin(ctx);
    const documents = await ctx.runQuery(internal.freshness.getDocumentsForFreshness, {
      sourceId: args.sourceId,
      documentId: args.documentId
    });

    const summary = {
      total: documents.length,
      ok: 0,
      changed: 0,
      failed: 0,
      removed: 0
    };

    for (const document of documents as Array<any>) {
      try {
        const fetched = await fetchAndExtractUrl(document.url);
        const newHash = sha256(fetched.cleanedContent);
        if (newHash !== document.contentHash) {
          summary.changed += 1;
          await ctx.runMutation(internal.freshness.upsertFreshnessOutcome, {
            sourceId: document.sourceId,
            documentId: document._id,
            url: document.url,
            status: "changed",
            oldHash: document.contentHash,
            newHash,
            fetchedAt: Date.now(),
            content: fetched.cleanedContent,
            rawContent: fetched.rawContent
          });
        } else {
          summary.ok += 1;
          await ctx.runMutation(internal.freshness.upsertFreshnessOutcome, {
            sourceId: document.sourceId,
            documentId: document._id,
            url: document.url,
            status: "ok",
            oldHash: document.contentHash,
            newHash: document.contentHash
          });
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : "Freshness check başarısız.";
        const status = message.includes("404") ? "removed" : "failed";
        if (status === "removed") {
          summary.removed += 1;
        } else {
          summary.failed += 1;
        }
        await ctx.runMutation(internal.freshness.upsertFreshnessOutcome, {
          sourceId: document.sourceId,
          documentId: document._id,
          url: document.url,
          status,
          oldHash: document.contentHash,
          error: message
        });
      }
    }

    return summary;
  }
});
