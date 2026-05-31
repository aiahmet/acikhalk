import { query } from "./_generated/server";
import { v } from "convex/values";
import { requireIdentity } from "./lib/auth";

export const listByAnswerId = query({
  args: {
    answerId: v.id("answers")
  },
  handler: async (ctx, args) => {
    await requireIdentity(ctx);
    return await ctx.db
      .query("citations")
      .withIndex("by_answerId", (q) => q.eq("answerId", args.answerId))
      .collect();
  }
});

