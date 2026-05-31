# AçıkHak v0.2 Roadmap

## 1. Objective

v0.1 delivered the full MVP loop:

```txt
source → ingest → chunk → embed → retrieve → answer → cite → refuse if unsupported
```

v0.2 should harden the product into a reliable, testable, source-management-first RAG system.

Primary goal:

```txt
Improve ingestion quality, retrieval reliability, citation accuracy, admin control, and production readiness.
```

## 2. v0.2 Priorities

```txt
1. Real source ingestion
2. Better retrieval quality
3. Citation verification
4. Source freshness tracking
5. Admin review workflow
6. Eval dashboard
7. Production observability
8. Safer privacy behavior
```

## 3. Key User Stories

```txt
As an admin, I can ingest real official URLs and inspect extracted content before publishing.

As an admin, I can mark documents as draft, reviewed, active, outdated, or disabled.

As a user, I only receive answers from reviewed and active sources.

As a user, I can see exact citations and source freshness.

As a maintainer, I can run evals and detect regressions before release.
```

## 4. Data Model Upgrades

Extend `documents`:

```ts
documents: {
  sourceId: Id<"sources">
  title: string
  url: string
  content: string
  contentHash: string
  fetchedAt: number
  publishedAt?: number
  reviewedAt?: number
  status: "draft" | "reviewed" | "active" | "outdated" | "disabled"
  extractionMethod: "manual" | "url" | "pdf"
  lastChangedAt?: number
}
```

Extend `documentChunks`:

```ts
documentChunks: {
  documentId: Id<"documents">
  sourceId: Id<"sources">
  text: string
  embedding: number[]
  title: string
  url: string
  section?: string
  chunkIndex: number
  tokenCount: number
  contentHash: string
  fetchedAt: number
  status: "active" | "disabled"
}
```

Add `sourceChecks`:

```ts
sourceChecks: {
  sourceId: Id<"sources">
  documentId?: Id<"documents">
  url: string
  checkedAt: number
  status: "ok" | "changed" | "failed" | "removed"
  oldHash?: string
  newHash?: string
  error?: string
}
```

Add `evalRuns`:

```ts
evalRuns: {
  startedAt: number
  completedAt?: number
  model: string
  totalCases: number
  passed: number
  failed: number
  citationCoverage: number
  refusalAccuracy: number
  notes?: string
}
```

## 5. Real URL Ingestion

Current ingestion exists. v0.2 should make it robust for real public-service pages.

### Tasks

```txt
Add URL fetcher
Extract readable page content
Remove nav/footer/sidebar noise
Normalize whitespace
Detect duplicate content hashes
Store raw + cleaned content
Create ingestion status states
Add ingestion error logs
```

### Ingestion states

```txt
pending
fetching
extracting
chunking
embedding
completed
failed
```

### Deliverable

```txt
Admins can ingest official URLs directly from /admin and review extracted content before activation.
```

## 6. Admin Review Workflow

v0.2 should prevent unreviewed documents from reaching users.

### Document lifecycle

```txt
draft → reviewed → active
draft → disabled
active → outdated
outdated → active
```

### Admin actions

```txt
Preview extracted content
Approve document
Disable document
Mark document outdated
Re-run ingestion
View generated chunks
View embedding status
View retrieval test against document
```

### Retrieval rule

```txt
Only active documents and active chunks are available to user-facing retrieval.
```

## 7. Retrieval Quality Upgrade

v0.2 should improve relevance and reduce weak answers.

### Tasks

```txt
Add hybrid retrieval if possible
Add keyword fallback
Add minimum relevance threshold
Add source diversity control
Add chunk deduplication
Add max context budget
Add retrieval debug panel
```

### Retrieval config

```ts
retrievalConfig: {
  topK: 8
  minScore: 0.68
  maxChunksPerDocument: 3
  maxContextTokens: 6000
  requireActiveDocuments: true
}
```

### Debug output

```ts
{
  question: string
  retrievedChunks: Array<{
    title: string
    url: string
    score: number
    chunkIndex: number
    preview: string
  }>
  shouldAnswer: boolean
  refusalReason?: string
}
```

## 8. Citation Verification

The assistant must not invent citations.

### Tasks

```txt
Require citations to reference retrieved chunk IDs
Validate citation URLs against retrieved chunks
Validate quoted text exists in retrieved chunk text
Reject LLM citations that do not match retrieved context
Add fallback citation builder from retrieved chunks
```

### Citation rule

```txt
Every citation must map to a real documentChunk ID used in the retrieval context.
```

### Deliverable

```txt
Generated answers cannot cite sources that were not retrieved.
```

## 9. Refusal Logic v2

Improve refusal behavior before and after LLM generation.

### Pre-generation refusal

```txt
No chunks above threshold
Only disabled/outdated sources found
Question asks for personal eligibility decision
Question asks for legal/medical/financial advice
Question requires private personal data
```

### Post-generation refusal

```txt
No valid citations
Answer contains unsupported claims
Answer uses outside-source language
LLM output fails JSON validation
```

### Deliverable

```txt
Refusals become deterministic and test-covered.
```

## 10. Eval Dashboard

v0.1 has eval logic. v0.2 should make it visible and useful.

### Admin eval page

```txt
/admin/evals
```

### Features

```txt
Run eval suite
View pass/fail cases
Compare model performance
Inspect failed retrieval
Inspect failed citations
Track refusal accuracy
Export eval run JSON
```

### Eval metrics

```txt
citationCoverage
refusalAccuracy
retrievalHitRate
wrongSourceRate
jsonValidityRate
averageLatency
averageCost
```

## 11. Source Freshness

Public-service information changes. v0.2 should track freshness.

### Tasks

```txt
Add scheduled source checks
Re-fetch URLs
Compare content hashes
Mark changed documents as outdated
Show freshness badge in citation cards
Show outdated source warnings
```

### Citation freshness badges

```txt
Fresh
Changed
Outdated
Fetch failed
Unknown
```

### Deliverable

```txt
Users and admins can see whether a source may be stale.
```

## 12. Privacy v2

Strengthen sensitive-data handling before OpenRouter calls.

### Tasks

```txt
Run PII detection before retrieval and LLM calls
Show blocking warning for high-risk PII
Redact detected PII before storage
Add no-retention setting
Add admin config for logging mode
Avoid storing raw user questions if no-retention is enabled
```

### PII handling modes

```txt
off
warn
redact
block
```

Recommended default:

```txt
warn + redact
```

## 13. Observability

Add basic production monitoring.

### Track

```txt
question count
answer count
refusal count
retrieval failure rate
LLM error rate
average latency
average cost
citation validation failure rate
ingestion failure rate
```

### Deliverable

```txt
Admin can see whether the system is healthy.
```

## 14. UI Improvements

### User UI

```txt
Better empty state
Clear refusal cards
Citation freshness badges
Source filter display
Copy answer
Report wrong source
Mobile polish
```

### Admin UI

```txt
Document status filters
Ingestion logs
Chunk preview
Retrieval debugger
Eval results page
Source freshness page
```

## 15. Testing Requirements

Add or expand tests for:

```txt
URL ingestion
content cleaning
chunk metadata preservation
retrieval threshold behavior
citation validation
refusal triggers
PII redaction modes
eval scoring
document lifecycle states
```

Minimum v0.2 validation:

```txt
npm run lint
npm run typecheck
npm test
npm run build
```

Target:

```txt
25+ tests
All passing
No TypeScript errors
No build errors
```

## 16. v0.2 Acceptance Criteria

v0.2 is complete when:

```txt
Admins can ingest real official URLs.
Admins can review and activate documents.
Users only receive answers from active reviewed sources.
Retrieval has score thresholds and debug visibility.
Citations are validated against retrieved chunks.
Outdated or changed sources are tracked.
Eval runs are visible in the admin UI.
Privacy handling supports warn/redact/block modes.
All tests, lint, typecheck, and build pass.
```

## 17. Suggested Implementation Order

```txt
1. Document status lifecycle
2. URL ingestion pipeline
3. Admin review UI
4. Active-only retrieval
5. Retrieval thresholds + debug output
6. Citation validator
7. Refusal logic v2
8. Eval dashboard
9. Source freshness checks
10. Privacy modes
11. Observability metrics
12. UI polish
13. Test expansion
14. README update
```

## 18. v0.2 Definition

```txt
AçıkHak v0.2 is a hardened RAG assistant where official URLs can be ingested, reviewed, activated, retrieved, cited, evaluated, and monitored with deterministic refusal and citation validation.
```
