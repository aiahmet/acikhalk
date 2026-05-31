import { internalMutation, query } from "./_generated/server";
import { v } from "convex/values";
import { requireAdmin } from "./lib/auth";

export const logEvent = internalMutation({
  args: {
    kind: v.union(
      v.literal("question"),
      v.literal("answer"),
      v.literal("refusal"),
      v.literal("retrieval_failure"),
      v.literal("llm_error"),
      v.literal("citation_validation_failure"),
      v.literal("ingestion_failure")
    ),
    latencyMs: v.optional(v.number()),
    cost: v.optional(v.number())
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    await ctx.db.insert("observabilityEvents", {
      kind: args.kind,
      latencyMs: args.latencyMs,
      cost: args.cost,
      createdAt: Date.now()
    });
    return null;
  }
});

export const getDashboardMetrics = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const now = Date.now();
    const oneDayAgo = now - 24 * 60 * 60 * 1000;
    const events = await ctx.db
      .query("observabilityEvents")
      .withIndex("by_createdAt", (q) => q.gte("createdAt", oneDayAgo))
      .collect();

    const countByKind = new Map<string, number>();
    let latencyTotal = 0;
    let latencyCount = 0;
    let costTotal = 0;
    let costCount = 0;

    for (const event of events) {
      countByKind.set(event.kind, (countByKind.get(event.kind) ?? 0) + 1);
      if (typeof event.latencyMs === "number") {
        latencyTotal += event.latencyMs;
        latencyCount += 1;
      }
      if (typeof event.cost === "number") {
        costTotal += event.cost;
        costCount += 1;
      }
    }

    const questionCount = countByKind.get("question") ?? 0;
    const answerCount = countByKind.get("answer") ?? 0;
    const refusalCount = countByKind.get("refusal") ?? 0;
    const retrievalFailureCount = countByKind.get("retrieval_failure") ?? 0;
    const llmErrorCount = countByKind.get("llm_error") ?? 0;
    const citationValidationFailureCount = countByKind.get("citation_validation_failure") ?? 0;
    const ingestionFailureCount = countByKind.get("ingestion_failure") ?? 0;

    return {
      questionCount,
      answerCount,
      refusalCount,
      retrievalFailureRate: questionCount === 0 ? 0 : retrievalFailureCount / questionCount,
      llmErrorRate: questionCount === 0 ? 0 : llmErrorCount / questionCount,
      averageLatency: latencyCount === 0 ? 0 : latencyTotal / latencyCount,
      averageCost: costCount === 0 ? 0 : costTotal / costCount,
      citationValidationFailureRate: answerCount === 0 ? 0 : citationValidationFailureCount / answerCount,
      ingestionFailureRate: ingestionFailureCount
    };
  }
});

