import { action, internalMutation, internalQuery, query } from "./_generated/server";
import { api, internal } from "./_generated/api";
import { v } from "convex/values";
import { defaultAnswerModel } from "../lib/llm/models";
import { generateGroundedAnswer } from "../lib/llm/openrouter";
import {
  evaluatePostGenerationRefusal,
  evaluatePreGenerationRefusal,
  PreGenerationRefusalInput
} from "../lib/llm/refusal";
import { applyPiiHandlingMode, prepareQuestionForStorage } from "../lib/privacy/pii";
import { requireIdentity } from "./lib/auth";
import { validateOrBuildCitations } from "../lib/citations/citation-validator";
import { retrievalConfig } from "../lib/retrieval/config";

function resolveFreshnessBadge(documentStatus: string, sourceCheckStatus?: string) {
  if (documentStatus === "outdated") {
    return "Outdated";
  }
  if (sourceCheckStatus === "changed") {
    return "Changed";
  }
  if (sourceCheckStatus === "failed" || sourceCheckStatus === "removed") {
    return "Fetch failed";
  }
  if (sourceCheckStatus === "ok") {
    return "Fresh";
  }
  return "Unknown";
}

export const getCitationFreshnessInternal = internalQuery({
  args: {
    documentIds: v.array(v.id("documents"))
  },
  handler: async (ctx, args) => {
    const freshness: Record<string, string> = {};
    for (const documentId of args.documentIds) {
      const document = await ctx.db.get(documentId);
      if (!document) {
        continue;
      }
      const latestCheck = await ctx.db
        .query("sourceChecks")
        .withIndex("by_documentId", (q) => q.eq("documentId", documentId))
        .order("desc")
        .first();
      freshness[documentId.toString()] = resolveFreshnessBadge(document.status, latestCheck?.status);
    }
    return freshness;
  }
});

export const saveAnswerWithCitations = internalMutation({
  args: {
    userId: v.string(),
    question: v.string(),
    answer: v.string(),
    model: v.string(),
    status: v.union(v.literal("answered"), v.literal("refused")),
    limitations: v.optional(v.string()),
    retrievalDebug: v.optional(v.string()),
    privacyMode: v.optional(v.union(v.literal("off"), v.literal("warn"), v.literal("redact"), v.literal("block"))),
    citations: v.array(
      v.object({
        documentId: v.id("documents"),
        chunkId: v.id("documentChunks"),
        title: v.string(),
        institution: v.string(),
        url: v.string(),
        quote: v.string(),
        fetchedAt: v.optional(v.number()),
        freshness: v.optional(
          v.union(v.literal("Fresh"), v.literal("Changed"), v.literal("Outdated"), v.literal("Fetch failed"), v.literal("Unknown"))
        )
      })
    )
  },
  returns: v.id("answers"),
  handler: async (ctx, args) => {
    const answerId = await ctx.db.insert("answers", {
      userId: args.userId,
      question: args.question,
      answer: args.answer,
      model: args.model,
      status: args.status,
      limitations: args.limitations,
      retrievalDebug: args.retrievalDebug,
      privacyMode: args.privacyMode,
      createdAt: Date.now()
    });
    for (const citation of args.citations) {
      await ctx.db.insert("citations", {
        answerId,
        ...citation
      });
    }
    return answerId;
  }
});

export const listMyAnswers = action({
  args: {},
  handler: async (ctx): Promise<any> => {
    const identity = await requireIdentity(ctx);
    return await ctx.runQuery(internal.answers.listAnswersByUser, {
      userId: identity.subject
    });
  }
});

export const myAnswerHistory = query({
  args: {},
  handler: async (ctx) => {
    const identity = await requireIdentity(ctx);
    return await ctx.db
      .query("answers")
      .withIndex("by_userId", (q) => q.eq("userId", identity.subject))
      .order("desc")
      .take(20);
  }
});

export const listAnswersByUser = internalQuery({
  args: {
    userId: v.string()
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("answers")
      .withIndex("by_userId", (q) => q.eq("userId", args.userId))
      .order("desc")
      .take(20);
  }
});

export const askQuestion = action({
  args: {
    question: v.string(),
    simpleLanguage: v.optional(v.boolean())
  },
  handler: async (ctx, args): Promise<any> => {
    const startedAt = Date.now();
    const identity = await requireIdentity(ctx);

    await ctx.runMutation(internal.observability.logEvent, {
      kind: "question"
    });

    const privacyConfig = await ctx.runQuery(internal.config.getConfigInternal, {});
    const privacyResult = applyPiiHandlingMode(args.question, privacyConfig.piiMode);

    if (privacyResult.shouldBlock) {
      const refusal = {
        status: "refused" as const,
        answer: "Soruda kişisel veri tespit edildiği için güvenlik politikası gereği yanıt üretemiyorum.",
        citations: [] as Array<any>,
        limitations: "PII block mode aktif."
      };
      const answerId = await ctx.runMutation(internal.answers.saveAnswerWithCitations, {
        userId: identity.subject,
        question: prepareQuestionForStorage(args.question, privacyConfig.noRetention, privacyConfig.piiMode),
        answer: refusal.answer,
        model: defaultAnswerModel,
        status: refusal.status,
        limitations: refusal.limitations,
        retrievalDebug: undefined,
        privacyMode: privacyConfig.piiMode,
        citations: []
      });
      await ctx.runMutation(internal.observability.logEvent, {
        kind: "refusal",
        latencyMs: Date.now() - startedAt
      });
      return { ...refusal, answerId, piiDetected: privacyResult.matches, retrievalDebug: null };
    }

    const preparedQuestion = privacyResult.preparedText;
    const retrieval = await ctx.runAction(api.retrieval.searchRelevantChunks, {
      question: preparedQuestion,
      limit: retrievalConfig.topK,
      scoreThreshold: retrievalConfig.minScore
    });

    const preRefusalInput: PreGenerationRefusalInput = {
      question: preparedQuestion,
      piiMatches: privacyResult.matches,
      hasRelevantChunks: retrieval.shouldAnswer,
      onlyInactiveMatches: retrieval.onlyInactiveMatches
    };
    const preRefusal = evaluatePreGenerationRefusal(preRefusalInput);
    if (preRefusal.shouldRefuse) {
      const refusal = {
        status: "refused" as const,
        answer: "Bu soru için güvenilir ve yeterli resmi kanıt bulamadım. Tahmin yürütmeden duruyorum.",
        citations: [] as Array<any>,
        limitations: preRefusal.reason
      };
      const answerId = await ctx.runMutation(internal.answers.saveAnswerWithCitations, {
        userId: identity.subject,
        question:
          privacyConfig.loggingMode === "none"
            ? "[LOGGING_DISABLED]"
            : prepareQuestionForStorage(args.question, privacyConfig.noRetention, privacyConfig.piiMode),
        answer: refusal.answer,
        model: defaultAnswerModel,
        status: refusal.status,
        limitations: refusal.limitations,
        retrievalDebug: privacyConfig.loggingMode === "full" ? JSON.stringify(retrieval) : undefined,
        privacyMode: privacyConfig.piiMode,
        citations: []
      });
      await ctx.runMutation(internal.observability.logEvent, {
        kind: "retrieval_failure",
        latencyMs: Date.now() - startedAt
      });
      await ctx.runMutation(internal.observability.logEvent, {
        kind: "refusal",
        latencyMs: Date.now() - startedAt
      });
      return { ...refusal, answerId, piiDetected: privacyResult.matches, retrievalDebug: retrieval };
    }

    try {
      const llmResult = await generateGroundedAnswer(
        preparedQuestion,
        retrieval.retrievedChunks.map((chunk: any) => ({
          chunkId: chunk.chunkId,
          documentId: chunk.documentId,
          title: chunk.title,
          institution: chunk.institution,
          url: chunk.url,
          quote: chunk.quote.slice(0, 900),
          fetchedAt: chunk.fetchedAt
        })),
        Boolean(args.simpleLanguage)
      );

      const citationValidation = validateOrBuildCitations(
        llmResult.parsed.citations,
        retrieval.retrievedChunks.map((chunk: any) => ({
          chunkId: chunk.chunkId,
          documentId: chunk.documentId,
          title: chunk.title,
          institution: chunk.institution,
          url: chunk.url,
          text: chunk.quote,
          fetchedAt: chunk.fetchedAt
        }))
      );

      const postRefusal = evaluatePostGenerationRefusal({
        answer: llmResult.parsed.answer,
        jsonValid: llmResult.jsonValid,
        validCitationCount: citationValidation.validCitations.length,
        citationValidationFailed: citationValidation.invalidCitations.length > 0 && !citationValidation.usedFallback
      });

      if (citationValidation.invalidCitations.length > 0) {
        await ctx.runMutation(internal.observability.logEvent, {
          kind: "citation_validation_failure"
        });
      }

      const shouldRefuse = llmResult.parsed.status === "refused" || postRefusal.shouldRefuse;
      const finalStatus = shouldRefuse ? "refused" : "answered";
      const finalAnswer = shouldRefuse
        ? "Kaynak/doğrulama koşulları sağlanamadığı için bu soruya güvenli bir yanıt veremiyorum."
        : llmResult.parsed.answer;
      const finalLimitations = shouldRefuse
        ? postRefusal.reason ?? llmResult.parsed.limitations
        : llmResult.parsed.limitations;

      const freshness = await ctx.runQuery(internal.answers.getCitationFreshnessInternal, {
        documentIds: citationValidation.validCitations.map((citation) => citation.documentId as any)
      });

      const persistedCitations = finalStatus === "answered"
        ? citationValidation.validCitations.map((citation) => ({
            documentId: citation.documentId as any,
            chunkId: citation.chunkId as any,
            title: citation.title,
            institution: citation.institution,
            url: citation.url,
            quote: citation.quote,
            fetchedAt: citation.fetchedAt,
            freshness: (freshness[citation.documentId] ?? "Unknown") as "Fresh" | "Changed" | "Outdated" | "Fetch failed" | "Unknown"
          }))
        : [];

      const storedQuestion =
        privacyConfig.loggingMode === "none"
          ? "[LOGGING_DISABLED]"
          : privacyConfig.loggingMode === "minimal"
            ? prepareQuestionForStorage(args.question, privacyConfig.noRetention, privacyConfig.piiMode).slice(0, 180)
            : prepareQuestionForStorage(args.question, privacyConfig.noRetention, privacyConfig.piiMode);

      const answerId = await ctx.runMutation(internal.answers.saveAnswerWithCitations, {
        userId: identity.subject,
        question: storedQuestion,
        answer: finalAnswer,
        model: defaultAnswerModel,
        status: finalStatus,
        limitations: finalLimitations,
        retrievalDebug: privacyConfig.loggingMode === "full" ? JSON.stringify(retrieval) : undefined,
        privacyMode: privacyConfig.piiMode,
        citations: persistedCitations
      });

      await ctx.runMutation(internal.observability.logEvent, {
        kind: finalStatus === "answered" ? "answer" : "refusal",
        latencyMs: Date.now() - startedAt
      });

      return {
        answerId,
        status: finalStatus,
        answer: finalAnswer,
        limitations: finalLimitations,
        citations: persistedCitations,
        piiDetected: privacyResult.matches,
        retrievalDebug: retrieval
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : "LLM çağrısı başarısız.";
      await ctx.runMutation(internal.observability.logEvent, {
        kind: "llm_error",
        latencyMs: Date.now() - startedAt
      });
      const answerId = await ctx.runMutation(internal.answers.saveAnswerWithCitations, {
        userId: identity.subject,
        question:
          privacyConfig.loggingMode === "none"
            ? "[LOGGING_DISABLED]"
            : prepareQuestionForStorage(args.question, privacyConfig.noRetention, privacyConfig.piiMode),
        answer: "Model yanıtı doğrulanamadığı için güvenli bir cevap üretemedim.",
        model: defaultAnswerModel,
        status: "refused",
        limitations: message,
        retrievalDebug: privacyConfig.loggingMode === "full" ? JSON.stringify(retrieval) : undefined,
        privacyMode: privacyConfig.piiMode,
        citations: []
      });
      return {
        answerId,
        status: "refused" as const,
        answer: "Model yanıtı doğrulanamadığı için güvenli bir cevap üretemedim.",
        limitations: message,
        citations: [],
        piiDetected: privacyResult.matches,
        retrievalDebug: retrieval
      };
    }
  }
});

