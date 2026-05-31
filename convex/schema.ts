import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    clerkUserId: v.string(),
    email: v.optional(v.string()),
    role: v.union(v.literal("admin"), v.literal("user")),
    createdAt: v.number(),
    updatedAt: v.number()
  }).index("by_clerkUserId", ["clerkUserId"]),

  sources: defineTable({
    name: v.string(),
    institution: v.string(),
    baseUrl: v.string(),
    status: v.union(v.literal("active"), v.literal("disabled")),
    createdAt: v.number(),
    lastCheckedAt: v.optional(v.number())
  })
    .index("by_status", ["status"])
    .index("by_baseUrl", ["baseUrl"]),

  documents: defineTable({
    sourceId: v.id("sources"),
    title: v.string(),
    institution: v.string(),
    url: v.string(),
    rawContent: v.optional(v.string()),
    content: v.string(),
    contentHash: v.string(),
    fetchedAt: v.number(),
    publishedAt: v.optional(v.number()),
    reviewedAt: v.optional(v.number()),
    status: v.union(
      v.literal("draft"),
      v.literal("reviewed"),
      v.literal("active"),
      v.literal("outdated"),
      v.literal("disabled")
    ),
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
    ingestionError: v.optional(v.string()),
    lastChangedAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number()
  })
    .index("by_sourceId", ["sourceId"])
    .index("by_contentHash", ["contentHash"])
    .index("by_status", ["status"])
    .index("by_sourceId_status", ["sourceId", "status"]),

  documentChunks: defineTable({
    documentId: v.id("documents"),
    sourceId: v.id("sources"),
    title: v.string(),
    institution: v.string(),
    url: v.string(),
    section: v.optional(v.string()),
    text: v.string(),
    embedding: v.array(v.float64()),
    chunkIndex: v.number(),
    tokenCount: v.number(),
    contentHash: v.string(),
    fetchedAt: v.number(),
    status: v.union(v.literal("active"), v.literal("disabled"))
  })
    .index("by_documentId", ["documentId"])
    .index("by_sourceId", ["sourceId"])
    .index("by_status", ["status"])
    .vectorIndex("by_embedding", {
      vectorField: "embedding",
      dimensions: 1536,
      filterFields: ["sourceId", "status", "documentId"]
    }),

  answers: defineTable({
    userId: v.string(),
    question: v.string(),
    answer: v.string(),
    model: v.string(),
    status: v.union(v.literal("answered"), v.literal("refused")),
    limitations: v.optional(v.string()),
    retrievalDebug: v.optional(v.string()),
    privacyMode: v.optional(v.union(v.literal("off"), v.literal("warn"), v.literal("redact"), v.literal("block"))),
    createdAt: v.number()
  })
    .index("by_userId", ["userId"])
    .index("by_status", ["status"]),

  citations: defineTable({
    answerId: v.id("answers"),
    documentId: v.id("documents"),
    chunkId: v.id("documentChunks"),
    title: v.string(),
    institution: v.string(),
    url: v.string(),
    quote: v.string(),
    fetchedAt: v.optional(v.number()),
    freshness: v.optional(v.union(v.literal("Fresh"), v.literal("Changed"), v.literal("Outdated"), v.literal("Fetch failed"), v.literal("Unknown")))
  }).index("by_answerId", ["answerId"]),

  feedback: defineTable({
    answerId: v.id("answers"),
    userId: v.string(),
    value: v.union(v.literal("up"), v.literal("down")),
    note: v.optional(v.string()),
    createdAt: v.number()
  })
    .index("by_answerId", ["answerId"])
    .index("by_userId", ["userId"]),

  ingestionJobs: defineTable({
    documentId: v.id("documents"),
    sourceId: v.id("sources"),
    status: v.union(
      v.literal("pending"),
      v.literal("fetching"),
      v.literal("extracting"),
      v.literal("chunking"),
      v.literal("embedding"),
      v.literal("completed"),
      v.literal("failed")
    ),
    error: v.optional(v.string()),
    createdAt: v.number(),
    finishedAt: v.optional(v.number())
  })
    .index("by_documentId", ["documentId"])
    .index("by_status", ["status"]),

  ingestionLogs: defineTable({
    documentId: v.id("documents"),
    sourceId: v.id("sources"),
    status: v.union(
      v.literal("pending"),
      v.literal("fetching"),
      v.literal("extracting"),
      v.literal("chunking"),
      v.literal("embedding"),
      v.literal("completed"),
      v.literal("failed")
    ),
    message: v.string(),
    createdAt: v.number()
  })
    .index("by_documentId", ["documentId"])
    .index("by_sourceId", ["sourceId"]),

  sourceChecks: defineTable({
    sourceId: v.id("sources"),
    documentId: v.optional(v.id("documents")),
    url: v.string(),
    checkedAt: v.number(),
    status: v.union(v.literal("ok"), v.literal("changed"), v.literal("failed"), v.literal("removed")),
    oldHash: v.optional(v.string()),
    newHash: v.optional(v.string()),
    error: v.optional(v.string())
  })
    .index("by_sourceId", ["sourceId"])
    .index("by_documentId", ["documentId"])
    .index("by_url", ["url"]),

  evalCases: defineTable({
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
    notes: v.optional(v.string()),
    createdAt: v.number()
  }).index("by_category", ["category"]),

  evalRuns: defineTable({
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
  }).index("by_startedAt", ["startedAt"]),

  observabilityEvents: defineTable({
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
    cost: v.optional(v.number()),
    createdAt: v.number()
  })
    .index("by_kind", ["kind"])
    .index("by_createdAt", ["createdAt"]),

  adminConfig: defineTable({
    piiMode: v.union(v.literal("off"), v.literal("warn"), v.literal("redact"), v.literal("block")),
    noRetention: v.boolean(),
    loggingMode: v.union(v.literal("full"), v.literal("minimal"), v.literal("none")),
    createdAt: v.number(),
    updatedAt: v.number()
  }).index("by_updatedAt", ["updatedAt"])
});
