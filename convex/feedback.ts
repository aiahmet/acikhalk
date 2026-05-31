import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { requireIdentity } from "./lib/auth";

export const submitFeedback = mutation({
  args: {
    answerId: v.id("answers"),
    value: v.union(v.literal("up"), v.literal("down")),
    note: v.optional(v.string())
  },
  returns: v.id("feedback"),
  handler: async (ctx, args) => {
    const identity = await requireIdentity(ctx);
    return await ctx.db.insert("feedback", {
      answerId: args.answerId,
      userId: identity.subject,
      value: args.value,
      note: args.note,
      createdAt: Date.now()
    });
  }
});

export const listFeedbackForAnswer = query({
  args: {
    answerId: v.id("answers")
  },
  handler: async (ctx, args) => {
    await requireIdentity(ctx);
    return await ctx.db
      .query("feedback")
      .withIndex("by_answerId", (q) => q.eq("answerId", args.answerId))
      .collect();
  }
});

