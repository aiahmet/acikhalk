"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useAction, useMutation, useQuery } from "convex/react";
import { LoaderCircle, Play, RefreshCcw, Shield, SquareActivity } from "lucide-react";
import { api } from "@/lib/convex-api";
import { SourceForm } from "@/components/admin/source-form";
import { DocumentForm } from "@/components/admin/document-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton, SkeletonAdminItem } from "@/components/ui/skeleton";
import { ErrorBoundary } from "@/components/ui/error-boundary";
import { formatDate } from "@/lib/utils";

const statusFilters = ["all", "draft", "reviewed", "active", "outdated", "disabled"] as const;

export function AdminWorkspace() {
  const [statusFilter, setStatusFilter] = useState<(typeof statusFilters)[number]>("all");
  const [selectedDocumentId, setSelectedDocumentId] = useState<string>("");
  const [adminError, setAdminError] = useState<string | null>(null);
  const [loadingDocumentId, setLoadingDocumentId] = useState<string | null>(null);
  const [freshnessRunning, setFreshnessRunning] = useState(false);
  const [evalSummary, setEvalSummary] = useState<any>(null);
  const [retrievalQuestion, setRetrievalQuestion] = useState("");
  const [retrievalTestDocId, setRetrievalTestDocId] = useState("");
  const [retrievalTestResult, setRetrievalTestResult] = useState<any>(null);
  const [savingConfig, setSavingConfig] = useState(false);
  const [configDraft, setConfigDraft] = useState<null | {
    piiMode: "off" | "warn" | "redact" | "block";
    noRetention: boolean;
    loggingMode: "full" | "minimal" | "none";
  }>(null);

  const sourceStats = useQuery(api.sources.listSourceStats, {});
  const documents = useQuery(api.documents.listDocuments, {
    status: statusFilter === "all" ? undefined : statusFilter
  });
  const jobs = useQuery(api.ingestion.listIngestionJobs, {});
  const ingestionLogs = useQuery(
    api.ingestion.listIngestionLogs,
    selectedDocumentId ? { documentId: selectedDocumentId } : ({ documentId: undefined } as any)
  );
  const selectedDocumentChunks = useQuery(
    api.documents.listDocumentChunks,
    selectedDocumentId ? { documentId: selectedDocumentId } : ("skip" as any)
  );
  const recentChecks = useQuery(api.freshness.listRecentChecks, { sourceId: undefined });
  const privacyConfig = useQuery(api.config.getConfig, {});
  const metrics = useQuery(api.observability.getDashboardMetrics, {});

  const createSource = useMutation(api.sources.createSource);
  const setSourceStatus = useMutation(api.sources.setSourceStatus);
  const createDocument = useMutation(api.documents.createDocument);
  const updateDocumentStatus = useMutation(api.documents.updateDocumentStatus);
  const createIngestionJob = useMutation(api.ingestion.createIngestionJob);
  const ingestDocument = useAction(api.ingestion.ingestDocument);
  const ingestDocumentFromUrl = useAction(api.ingestion.ingestDocumentFromUrl);
  const reingestDocumentFromUrl = useAction(api.ingestion.reingestDocumentFromUrl);
  const runFreshnessCheck = useAction(api.freshness.runFreshnessCheck);
  const runEvalSuite = useAction(api.evals.runEvalSuite);
  const runDocumentRetrievalTest = useAction(api.documents.runDocumentRetrievalTest);
  const updateConfig = useMutation(api.config.updateConfig);

  useEffect(() => {
    if (!privacyConfig) {
      return;
    }
    setConfigDraft({
      piiMode: privacyConfig.piiMode,
      noRetention: Boolean(privacyConfig.noRetention),
      loggingMode: privacyConfig.loggingMode
    });
  }, [privacyConfig]);

  const sourceMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const source of sourceStats ?? []) {
      map.set(source._id, `${source.institution} / ${source.name}`);
    }
    return map;
  }, [sourceStats]);

  async function handleSourceCreate(payload: { name: string; institution: string; baseUrl: string }) {
    setAdminError(null);
    try {
      await createSource(payload);
    } catch (error) {
      setAdminError(error instanceof Error ? error.message : "Kaynak eklenemedi.");
    }
  }

  async function handleManualDocumentCreate(payload: {
    sourceId: string;
    title: string;
    url: string;
    content: string;
    publishedAt?: number;
  }) {
    setAdminError(null);
    try {
      const documentId = await createDocument({
        ...payload,
        extractionMethod: "manual",
        status: "draft"
      });
      await createIngestionJob({ documentId });
      await ingestDocument({ documentId });
    } catch (error) {
      setAdminError(error instanceof Error ? error.message : "Manual ingestion başarısız.");
    }
  }

  async function handleUrlDocumentIngest(payload: { sourceId: string; title: string; url: string; publishedAt?: number }) {
    setAdminError(null);
    try {
      await ingestDocumentFromUrl(payload);
    } catch (error) {
      setAdminError(error instanceof Error ? error.message : "URL ingestion başarısız.");
    }
  }

  async function handleIngest(documentId: string) {
    setLoadingDocumentId(documentId);
    setAdminError(null);
    try {
      await createIngestionJob({ documentId });
      await ingestDocument({ documentId });
    } catch (error) {
      setAdminError(error instanceof Error ? error.message : "Ingestion işlemi başlatılamadı.");
    } finally {
      setLoadingDocumentId(null);
    }
  }

  async function handleStatusUpdate(documentId: string, nextStatus: "draft" | "reviewed" | "active" | "outdated" | "disabled") {
    setAdminError(null);
    try {
      await updateDocumentStatus({
        documentId,
        status: nextStatus
      });
    } catch (error) {
      setAdminError(error instanceof Error ? error.message : "Doküman durumu güncellenemedi.");
    }
  }

  async function handleFreshnessRun() {
    setAdminError(null);
    setFreshnessRunning(true);
    try {
      await runFreshnessCheck({});
    } catch (error) {
      setAdminError(error instanceof Error ? error.message : "Freshness check başlatılamadı.");
    } finally {
      setFreshnessRunning(false);
    }
  }

  async function handleRunEvalSuite() {
    setAdminError(null);
    try {
      const result = await runEvalSuite({});
      setEvalSummary(result);
    } catch (error) {
      setAdminError(error instanceof Error ? error.message : "Eval suite çalıştırılamadı.");
    }
  }

  async function handleSaveConfig() {
    if (!configDraft) {
      return;
    }
    setSavingConfig(true);
    setAdminError(null);
    try {
      await updateConfig(configDraft);
    } catch (error) {
      setAdminError(error instanceof Error ? error.message : "Privacy konfigürasyonu kaydedilemedi.");
    } finally {
      setSavingConfig(false);
    }
  }

  async function handleRunRetrievalTest() {
    if (!retrievalTestDocId || !retrievalQuestion.trim()) {
      return;
    }
    setAdminError(null);
    try {
      const result = await runDocumentRetrievalTest({
        documentId: retrievalTestDocId,
        question: retrievalQuestion.trim()
      });
      setRetrievalTestResult(result);
    } catch (error) {
      setAdminError(error instanceof Error ? error.message : "Retrieval test çalıştırılamadı.");
    }
  }

  return (
    <section className="space-y-5">
      <header className="glass-panel rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold">Admin Kaynak Yönetimi (v0.2)</h1>
            <p className="mt-2 text-sm text-foreground/75">
              URL ingestion, doküman lifecycle, retrieval debug, freshness kontrolü, privacy modu ve observability metrikleri.
            </p>
          </div>
          <Link href="/admin/evals" className="rounded-xl border border-border bg-card px-4 py-2 text-sm font-semibold hover:bg-muted">
            Eval Dashboard
          </Link>
        </div>
      </header>

      {adminError ? <p className="rounded-xl border border-danger/40 bg-danger/5 p-3 text-sm text-danger">{adminError}</p> : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <SourceForm onSubmit={handleSourceCreate} />
        <DocumentForm
          sources={(sourceStats ?? []) as any[]}
          onManualSubmit={handleManualDocumentCreate}
          onUrlSubmit={handleUrlDocumentIngest}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-4 w-4" />
              Privacy v2
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {configDraft ? (
              <>
                <label className="grid gap-1 text-sm">
                  PII Mode
                  <select
                    className="h-10 rounded-xl border border-border bg-card px-3 text-sm"
                    value={configDraft.piiMode}
                    onChange={(event) =>
                      setConfigDraft((current) => (current ? { ...current, piiMode: event.target.value as any } : current))
                    }
                  >
                    <option value="off">off</option>
                    <option value="warn">warn</option>
                    <option value="redact">redact</option>
                    <option value="block">block</option>
                  </select>
                </label>
                <label className="grid gap-1 text-sm">
                  Logging Mode
                  <select
                    className="h-10 rounded-xl border border-border bg-card px-3 text-sm"
                    value={configDraft.loggingMode}
                    onChange={(event) =>
                      setConfigDraft((current) => (current ? { ...current, loggingMode: event.target.value as any } : current))
                    }
                  >
                    <option value="full">full</option>
                    <option value="minimal">minimal</option>
                    <option value="none">none</option>
                  </select>
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={Boolean(configDraft.noRetention)}
                    onChange={(event) =>
                      setConfigDraft((current) => (current ? { ...current, noRetention: event.target.checked } : current))
                    }
                  />
                  No retention
                </label>
                <Button onClick={handleSaveConfig} disabled={savingConfig}>
                  {savingConfig ? "Kaydediliyor..." : "Privacy Ayarlarını Kaydet"}
                </Button>
              </>
            ) : (
              <div className="space-y-3">
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-5 w-20" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-5 w-6" />
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <SquareActivity className="h-4 w-4" />
              Observability
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2 text-sm">
            <p>Soru sayısı: {metrics?.questionCount ?? "-"}</p>
            <p>Yanıt sayısı: {metrics?.answerCount ?? "-"}</p>
            <p>Ret sayısı: {metrics?.refusalCount ?? "-"}</p>
            <p>Retrieval fail rate: {metrics ? `${(metrics.retrievalFailureRate * 100).toFixed(1)}%` : "-"}</p>
            <p>LLM error rate: {metrics ? `${(metrics.llmErrorRate * 100).toFixed(1)}%` : "-"}</p>
            <p>Citation validation fail rate: {metrics ? `${(metrics.citationValidationFailureRate * 100).toFixed(1)}%` : "-"}</p>
            <p>Ortalama gecikme: {metrics ? `${Math.round(metrics.averageLatency)} ms` : "-"}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Kaynaklar</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {(sourceStats ?? []).map((source: any) => (
              <article key={source._id} className="flex items-center justify-between rounded-xl border border-border p-3">
                <div>
                  <p className="text-sm font-semibold">{source.institution}</p>
                  <p className="text-xs text-foreground/70">{source.name}</p>
                  <a href={source.baseUrl} className="text-xs text-accent hover:underline" target="_blank" rel="noreferrer">
                    {source.baseUrl}
                  </a>
                  <p className="mt-1 text-xs text-foreground/60">
                    Doküman: {source.documentCount} (aktif: {source.activeDocumentCount}) | Chunk: {source.chunkCount}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge>{source.status}</Badge>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      setSourceStatus({
                        sourceId: source._id,
                        status: source.status === "active" ? "disabled" : "active"
                      })
                    }
                  >
                    {source.status === "active" ? "Pasifleştir" : "Aktifleştir"}
                  </Button>
                </div>
              </article>
            ))}
            {!sourceStats ? (
              <>
                <SkeletonAdminItem />
                <SkeletonAdminItem />
              </>
            ) : sourceStats.length === 0 ? (
              <p className="text-sm text-foreground/70">Henüz kaynak yok.</p>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Freshness Kontrolü</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button onClick={handleFreshnessRun} disabled={freshnessRunning}>
              {freshnessRunning ? (
                <>
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                  Çalışıyor
                </>
              ) : (
                <>
                  <RefreshCcw className="h-4 w-4" />
                  Freshness Check Çalıştır
                </>
              )}
            </Button>
            {!recentChecks ? (
              <div className="space-y-2">
                <SkeletonAdminItem />
                <SkeletonAdminItem />
              </div>
            ) : null}
            <div className="max-h-56 space-y-2 overflow-auto">
              {(recentChecks ?? []).map((check: any) => (
                <article key={check._id} className="rounded-xl border border-border p-3 text-xs">
                  <div className="mb-1 flex items-center justify-between">
                    <Badge>{check.status}</Badge>
                    <span>{formatDate(check.checkedAt)}</span>
                  </div>
                  <p className="break-all text-foreground/75">{check.url}</p>
                  {check.error ? <p className="mt-1 text-danger">{check.error}</p> : null}
                </article>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <ErrorBoundary section="Doküman yaşam döngüsü">
      <Card>
        <CardHeader>
          <CardTitle>Doküman Lifecycle ve Ingestion</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {statusFilters.map((filter) => (
              <Button key={filter} size="sm" variant={statusFilter === filter ? "default" : "secondary"} onClick={() => setStatusFilter(filter)}>
                {filter}
              </Button>
            ))}
          </div>
          {!documents ? (
            <>
              <SkeletonAdminItem />
              <SkeletonAdminItem />
              <SkeletonAdminItem />
            </>
          ) : null}
          {(documents ?? []).map((document: any) => (
            <article key={document._id} className="rounded-xl border border-border p-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-sm font-semibold">{document.title}</p>
                  <p className="text-xs text-foreground/75">{sourceMap.get(document.sourceId) ?? document.sourceId}</p>
                  <a href={document.url} target="_blank" rel="noreferrer" className="text-xs text-accent hover:underline">
                    {document.url}
                  </a>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge>{document.status}</Badge>
                  <Badge>{document.ingestionState}</Badge>
                  <Button size="sm" variant="secondary" onClick={() => setSelectedDocumentId(document._id)}>
                    İncele
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => handleIngest(document._id)}
                    disabled={loadingDocumentId === document._id}
                  >
                    {loadingDocumentId === document._id ? (
                      <>
                        <LoaderCircle className="h-4 w-4 animate-spin" />
                        Ingest
                      </>
                    ) : (
                      <>
                        <Play className="h-4 w-4" />
                        Ingest
                      </>
                    )}
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => reingestDocumentFromUrl({ documentId: document._id })}>
                    URL'den Yenile
                  </Button>
                </div>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {(["draft", "reviewed", "active", "outdated", "disabled"] as const).map((nextStatus) => (
                  <Button
                    key={nextStatus}
                    size="sm"
                    variant="secondary"
                    disabled={document.status === nextStatus}
                    onClick={() => handleStatusUpdate(document._id, nextStatus)}
                  >
                    {nextStatus}
                  </Button>
                ))}
              </div>
              {document.ingestionError ? <p className="mt-2 text-xs text-danger">{document.ingestionError}</p> : null}
            </article>
          ))}
          {documents && documents.length === 0 ? (
            <p className="text-sm text-foreground/70">Filtreye uygun doküman yok.</p>
          ) : null}
        </CardContent>
      </Card>
      </ErrorBoundary>

      <div className="grid gap-4 lg:grid-cols-2">
        <ErrorBoundary section="Chunk önizleme">
        <Card>
          <CardHeader>
            <CardTitle>Seçili Doküman Chunk Önizleme</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-xs text-foreground/70">
              Seçili Doküman: {selectedDocumentId ? selectedDocumentId : "Yok"}
            </p>
            {!selectedDocumentChunks && selectedDocumentId ? (
              <div className="space-y-2">
                <SkeletonAdminItem />
                <SkeletonAdminItem />
              </div>
            ) : null}
            <div className="max-h-64 space-y-2 overflow-auto">
              {(selectedDocumentChunks ?? []).map((chunk: any) => (
                <article key={chunk._id} className="rounded-xl border border-border p-2 text-xs">
                  <div className="mb-1 flex items-center justify-between">
                    <Badge>#{chunk.chunkIndex}</Badge>
                    <span>{chunk.tokenCount} token</span>
                  </div>
                  <p className="text-foreground/75">{chunk.text.slice(0, 260)}</p>
                </article>
              ))}
              {selectedDocumentId && selectedDocumentChunks && selectedDocumentChunks.length === 0 ? (
                <p className="text-sm text-foreground/70">Bu dokümanda chunk yok.</p>
              ) : null}
            </div>
          </CardContent>
        </Card>
        </ErrorBoundary>

        <ErrorBoundary section="Ingestion logları">
        <Card>
          <CardHeader>
            <CardTitle>Ingestion Logları</CardTitle>
          </CardHeader>
          <CardContent className="max-h-64 space-y-2 overflow-auto">
            {!ingestionLogs ? (
              <>
                <SkeletonAdminItem />
                <SkeletonAdminItem />
              </>
            ) : null}
            {(ingestionLogs ?? []).map((log: any) => (
              <article key={log._id} className="rounded-xl border border-border p-2 text-xs">
                <div className="mb-1 flex items-center justify-between">
                  <Badge>{log.status}</Badge>
                  <span>{formatDate(log.createdAt)}</span>
                </div>
                <p className="text-foreground/75">{log.message}</p>
              </article>
            ))}
          </CardContent>
        </Card>
        </ErrorBoundary>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Retrieval Debugger</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <select
              className="h-10 rounded-xl border border-border bg-card px-3 text-sm"
              value={retrievalTestDocId}
              onChange={(event) => setRetrievalTestDocId(event.target.value)}
            >
              <option value="">Doküman seçin</option>
              {(documents ?? []).map((document: any) => (
                <option key={document._id} value={document._id}>
                  {document.title}
                </option>
              ))}
            </select>
            <input
              className="h-10 w-full rounded-xl border border-border bg-card px-3 text-sm"
              placeholder="Test sorusu"
              value={retrievalQuestion}
              onChange={(event) => setRetrievalQuestion(event.target.value)}
            />
            <Button onClick={handleRunRetrievalTest}>Retrieval Test Çalıştır</Button>
            {retrievalTestResult ? (
              <div className="rounded-xl border border-border bg-muted/40 p-3 text-xs">
                <p>Toplam retrieved: {retrievalTestResult.totalRetrieved}</p>
                <p>Seçili doküman eşleşmesi: {retrievalTestResult.related.length}</p>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Hızlı Eval</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button onClick={handleRunEvalSuite}>
              <RefreshCcw className="h-4 w-4" />
              Eval Çalıştır
            </Button>
            {evalSummary ? (
              <div className="grid gap-1 text-sm">
                <p>Toplam vaka: {evalSummary.total}</p>
                <p>Geçen vaka: {evalSummary.passed}</p>
                <p>Pass rate: {(evalSummary.passRate * 100).toFixed(1)}%</p>
                <p>Citation coverage: {(evalSummary.citationCoverage * 100).toFixed(1)}%</p>
                <p>Refusal accuracy: {(evalSummary.refusalAccuracy * 100).toFixed(1)}%</p>
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Son Ingestion İşleri</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
            {!jobs ? (
              <>
                <SkeletonAdminItem />
                <SkeletonAdminItem />
              </>
            ) : null}
            {(jobs ?? []).map((job: any) => (
            <article key={job._id} className="rounded-xl border border-border p-2 text-xs">
              <div className="flex items-center justify-between">
                <Badge>{job.status}</Badge>
                <span>{formatDate(job.createdAt)}</span>
              </div>
              <p className="mt-1 text-foreground/70">Source: {sourceMap.get(job.sourceId) ?? job.sourceId}</p>
              {job.error ? <p className="text-danger">{job.error}</p> : null}
            </article>
          ))}
        </CardContent>
      </Card>
    </section>
  );
}
