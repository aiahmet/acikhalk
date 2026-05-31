import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { requireIdentity } from "./lib/auth";

export const syncCurrentUser = mutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const identity = await requireIdentity(ctx);
    const existing = await ctx.db
      .query("users")
      .withIndex("by_clerkUserId", (q) => q.eq("clerkUserId", identity.subject))
      .unique();
    const now = Date.now();
    if (existing) {
      await ctx.db.patch(existing._id, {
        email: identity.email,
        updatedAt: now
      });
      return null;
    }
    await ctx.db.insert("users", {
      clerkUserId: identity.subject,
      email: identity.email,
      role: "user",
      createdAt: now,
      updatedAt: now
    });
    return null;
  }
});

export const me = query({
  args: {},
  returns: v.union(
    v.null(),
    v.object({
      clerkUserId: v.string(),
      email: v.optional(v.string()),
      role: v.union(v.literal("admin"), v.literal("user")),
      createdAt: v.number(),
      updatedAt: v.number()
    })
  ),
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      return null;
    }
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkUserId", (q) => q.eq("clerkUserId", identity.subject))
      .unique();
    if (!user) {
      return null;
    }
    return {
      clerkUserId: user.clerkUserId,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt
    };
  }
});

