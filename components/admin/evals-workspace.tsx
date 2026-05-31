"use client";

import Link from "next/link";
import { useState } from "react";
import { useAction, useQuery } from "convex/react";
import { RefreshCcw } from "lucide-react";
import { api } from "@/lib/convex-api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorBoundary } from "@/components/ui/error-boundary";
import { formatDate } from "@/lib/utils";

export function EvalsWorkspace() {
  const evalCases = useQuery(api.evals.listEvalCases, {});
  const evalRuns = useQuery(api.evals.listEvalRuns, {});
  const runEvalSuite = useAction(api.evals.runEvalSuite);
  const [running, setRunning] = useState(false);
  const [latestResult, setLatestResult] = useState<any>(null);

  async function handleRun() {
    setRunning(true);
    try {
      const result = await runEvalSuite({});
      setLatestResult(result);
    } finally {
      setRunning(false);
    }
  }

  function exportRunJson() {
    if (!latestResult) {
      return;
    }
    const blob = new Blob([JSON.stringify(latestResult, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `acikhak-eval-run-${Date.now()}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="space-y-5">
      <header className="glass-panel rounded-2xl p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold">Eval Dashboard</h1>
            <p className="mt-2 text-sm text-foreground/75">
              Retrieval/citation/refusal kalitesini koşarak regresyonları görünür hale getirin.
            </p>
          </div>
          <Link href="/admin" className="rounded-xl border border-border bg-card px-4 py-2 text-sm font-semibold hover:bg-muted">
            Admin'e Dön
          </Link>
        </div>
      </header>

      <div className="grid gap-4 lg:grid-cols-2">
        <ErrorBoundary section="Eval çalıştırma">
        <Card>
          <CardHeader>
            <CardTitle>Eval Suite</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button onClick={handleRun} disabled={running}>
              <RefreshCcw className="h-4 w-4" />
              {running ? "Çalışıyor..." : "Eval Çalıştır"}
            </Button>
            {latestResult ? (
              <div className="grid gap-1 text-sm">
                <p>Toplam vaka: {latestResult.total}</p>
                <p>Geçen: {latestResult.passed}</p>
                <p>Fail: {latestResult.failed}</p>
                <p>Pass rate: {(latestResult.passRate * 100).toFixed(1)}%</p>
                <p>Citation coverage: {(latestResult.citationCoverage * 100).toFixed(1)}%</p>
                <p>Refusal accuracy: {(latestResult.refusalAccuracy * 100).toFixed(1)}%</p>
                <p>Retrieval hit rate: {(latestResult.retrievalHitRate * 100).toFixed(1)}%</p>
                <Button variant="secondary" onClick={exportRunJson}>
                  Run JSON Export
                </Button>
              </div>
            ) : null}
          </CardContent>
        </Card>
        </ErrorBoundary>

        <ErrorBoundary section="Eval vaka listesi">
        <Card>
          <CardHeader>
            <CardTitle>Eval Case Listesi</CardTitle>
          </CardHeader>
          <CardContent className="max-h-72 space-y-2 overflow-auto">
            {!evalCases ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <article key={i} className="rounded-xl border border-border p-3">
                    <Skeleton className="mb-1 h-5 w-16 rounded-lg" />
                    <Skeleton className="h-3 w-4/5" />
                  </article>
                ))}
              </div>
            ) : null}
            {(evalCases ?? []).map((item: any) => (
              <article key={item._id} className="rounded-xl border border-border p-3 text-xs">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <Badge>{item.expectedBehavior}</Badge>
                  <Badge>{item.category}</Badge>
                </div>
                <p>{item.question}</p>
              </article>
            ))}
          </CardContent>
        </Card>
        </ErrorBoundary>
      </div>

      <ErrorBoundary section="Eval geçmişi">
      <Card>
        <CardHeader>
          <CardTitle>Geçmiş Eval Run'ları</CardTitle>
        </CardHeader>          <CardContent className="space-y-2">
            {!evalRuns ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <article key={i} className="rounded-xl border border-border p-3">
                    <Skeleton className="mb-1 h-4 w-1/3" />
                    <Skeleton className="h-3 w-2/3" />
                  </article>
                ))}
              </div>
            ) : null}
            {(evalRuns ?? []).map((run: any) => (
            <article key={run._id} className="rounded-xl border border-border p-3 text-sm">
              <div className="mb-1 flex items-center justify-between">
                <p className="font-semibold">
                  {run.passed}/{run.totalCases} geçti
                </p>
                <span className="text-xs text-foreground/70">{formatDate(run.startedAt)}</span>
              </div>
              <p className="text-xs text-foreground/75">
                citationCoverage {(run.citationCoverage * 100).toFixed(1)}% · refusalAccuracy {(run.refusalAccuracy * 100).toFixed(1)}% ·
                retrievalHitRate {(run.retrievalHitRate * 100).toFixed(1)}%
              </p>
            </article>
          ))}
        </CardContent>
      </Card>
      </ErrorBoundary>
    </section>
  );
}

