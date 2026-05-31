import { internalQuery, query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { requireAdmin, requireIdentity } from "./lib/auth";

const DEFAULT_CONFIG = {
  piiMode: "redact" as const,
  noRetention: false,
  loggingMode: "minimal" as const
};

export const getConfig = query({
  args: {},
  handler: async (ctx) => {
    await requireIdentity(ctx);
    const config = await ctx.db.query("adminConfig").order("desc").first();
    if (!config) {
      return DEFAULT_CONFIG;
    }
    return {
      piiMode: config.piiMode,
      noRetention: config.noRetention,
      loggingMode: config.loggingMode
    };
  }
});

export const updateConfig = mutation({
  args: {
    piiMode: v.union(v.literal("off"), v.literal("warn"), v.literal("redact"), v.literal("block")),
    noRetention: v.boolean(),
    loggingMode: v.union(v.literal("full"), v.literal("minimal"), v.literal("none"))
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const current = await ctx.db.query("adminConfig").order("desc").first();
    const now = Date.now();
    if (!current) {
      await ctx.db.insert("adminConfig", {
        ...args,
        createdAt: now,
        updatedAt: now
      });
      return null;
    }
    await ctx.db.patch(current._id, {
      ...args,
      updatedAt: now
    });
    return null;
  }
});

export const getConfigInternal = internalQuery({
  args: {},
  returns: v.object({
    piiMode: v.union(v.literal("off"), v.literal("warn"), v.literal("redact"), v.literal("block")),
    noRetention: v.boolean(),
    loggingMode: v.union(v.literal("full"), v.literal("minimal"), v.literal("none"))
  }),
  handler: async (ctx) => {
    const config = await ctx.db.query("adminConfig").order("desc").first();
    if (!config) {
      return DEFAULT_CONFIG;
    }
    return {
      piiMode: config.piiMode,
      noRetention: config.noRetention,
      loggingMode: config.loggingMode
    };
  }
});
