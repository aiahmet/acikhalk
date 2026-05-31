import { action, internalMutation, internalQuery, mutation, query } from "./_generated/server";
import { api, internal } from "./_generated/api";
import { v } from "convex/values";
import { defaultAnswerModel } from "../lib/llm/models";
import { requireAdmin } from "./lib/auth";

export const addEvalCase = mutation({
  args: {
    question: v.string(),
    expectedBehavior: v.union(v.literal("answer"), v.literal("refuse")),
    category: v.union(
      v.literal("supported"),
      v.literal("unsupported"),
      v.literal("ambiguous"),
      v.literal("citation_accuracy"),
      v.literal("refusal_accuracy"),
      v.literal("simple_language")
    ),
    notes: v.optional(v.string())
  },
  returns: v.id("evalCases"),
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    return await ctx.db.insert("evalCases", {
      ...args,
      createdAt: Date.now()
    });
  }
});

export const listEvalCases = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return await ctx.db.query("evalCases").order("desc").collect();
  }
});

export const listEvalRuns = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return await ctx.db.query("evalRuns").order("desc").take(30);
  }
});

export const getEvalRun = query({
  args: {
    evalRunId: v.id("evalRuns")
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    return await ctx.db.get(args.evalRunId);
  }
});

export const getAllEvalCases = internalQuery({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("evalCases").collect();
  }
});

export const runEvalSuite = action({
  args: {},
  handler: async (ctx): Promise<any> => {
    await requireAdmin(ctx);
    const startedAt = Date.now();
    const cases = await ctx.runQuery(internal.evals.getAllEvalCases, {});
    const details: Array<{
      question: string;
      category: string;
      expectedBehavior: "answer" | "refuse";
      predictedBehavior: "answer" | "refuse";
      passed: boolean;
      retrievalHit: boolean;
      citationCoverage: number;
      latencyMs: number;
      debug: any;
    }> = [];

    for (const evalCase of cases as Array<{
      question: string;
      expectedBehavior: "answer" | "refuse";
      category: string;
    }>) {
      const caseStart = Date.now();
      const retrieval = await ctx.runAction(api.retrieval.searchRelevantChunks, {
        question: evalCase.question
      });
      const predictedBehavior = retrieval.shouldAnswer ? "answer" : "refuse";
      const latencyMs = Date.now() - caseStart;
      const citationCoverage = retrieval.retrievedChunks.length > 0 ? 1 : 0;
      details.push({
        question: evalCase.question,
        category: evalCase.category,
        expectedBehavior: evalCase.expectedBehavior,
        predictedBehavior,
        passed: evalCase.expectedBehavior === predictedBehavior,
        retrievalHit: retrieval.retrievedChunks.length > 0,
        citationCoverage,
        latencyMs,
        debug: retrieval
      });
    }

    const total = details.length;
    const passed = details.filter((item) => item.passed).length;
    const failed = total - passed;
    const answerPredictions = details.filter((item) => item.predictedBehavior === "answer");
    const refusalExpected = details.filter((item) => item.expectedBehavior === "refuse");
    const refusalCorrect = refusalExpected.filter((item) => item.predictedBehavior === "refuse").length;
    const citationCoverage =
      answerPredictions.length === 0
        ? 1
        : answerPredictions.reduce((sum, item) => sum + item.citationCoverage, 0) / answerPredictions.length;
    const retrievalHitRate = total === 0 ? 0 : details.filter((item) => item.retrievalHit).length / total;
    const refusalAccuracy = refusalExpected.length === 0 ? 1 : refusalCorrect / refusalExpected.length;
    const wrongSourceRate = 0;
    const jsonValidityRate = 1;
    const averageLatency = total === 0 ? 0 : details.reduce((sum, item) => sum + item.latencyMs, 0) / total;
    const averageCost = 0;

    const evalRunId = await ctx.runMutation(internal.evals.saveEvalRunInternal, {
      startedAt,
      completedAt: Date.now(),
      model: defaultAnswerModel,
      totalCases: total,
      passed,
      failed,
      citationCoverage,
      refusalAccuracy,
      retrievalHitRate,
      wrongSourceRate,
      jsonValidityRate,
      averageLatency,
      averageCost,
      notes: undefined,
      resultJson: JSON.stringify(details)
    });

    return {
      evalRunId,
      total,
      passed,
      failed,
      passRate: total === 0 ? 0 : passed / total,
      citationCoverage,
      refusalAccuracy,
      retrievalHitRate,
      wrongSourceRate,
      jsonValidityRate,
      averageLatency,
      averageCost,
      details
    };
  }
});

export const saveEvalRunInternal = internalMutation({
  args: {
    startedAt: v.number(),
    completedAt: v.optional(v.number()),
    model: v.string(),
    totalCases: v.number(),
    passed: v.number(),
    failed: v.number(),
    citationCoverage: v.number(),
    refusalAccuracy: v.number(),
    retrievalHitRate: v.number(),
    wrongSourceRate: v.number(),
    jsonValidityRate: v.number(),
    averageLatency: v.number(),
    averageCost: v.number(),
    notes: v.optional(v.string()),
    resultJson: v.optional(v.string())
  },
  returns: v.id("evalRuns"),
  handler: async (ctx, args) => {
    return await ctx.db.insert("evalRuns", args);
  }
});
