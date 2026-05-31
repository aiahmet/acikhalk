"use client";

import { FormEvent, useMemo, useState } from "react";
import { useAction, useQuery } from "convex/react";
import { Copy } from "lucide-react";
import { api } from "@/lib/convex-api";
import { detectPii } from "@/lib/privacy/pii";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { ErrorBoundary } from "@/components/ui/error-boundary";
import { Skeleton, SkeletonChatItem } from "@/components/ui/skeleton";
import { CitationCard } from "@/components/citations/citation-card";
import { FeedbackButtons } from "@/components/feedback/feedback-buttons";
import { PrivacyWarning } from "@/components/privacy/privacy-warning";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";

interface AnswerResult {
  answerId: string;
  status: "answered" | "refused";
  answer: string;
  citations: Array<{
    chunkId?: string;
    title: string;
    institution: string;
    url: string;
    quote: string;
    freshness?: "Fresh" | "Changed" | "Outdated" | "Fetch failed" | "Unknown";
    fetchedAt?: number;
  }>;
  limitations: string;
  piiDetected?: Array<{
    type: string;
    value: string;
  }>;
  retrievalDebug?: {
    question: string;
    retrievedChunks: Array<{
      title: string;
      url: string;
      score: number;
      chunkIndex: number;
      preview: string;
    }>;
    shouldAnswer: boolean;
    refusalReason?: string;
  } | null;
}

export function ChatWorkspace() {
  const askQuestion = useAction(api.answers.askQuestion);
  const myHistory = useQuery(api.answers.myAnswerHistory, {});
  const config = useQuery(api.config.getConfig, {});
  const [question, setQuestion] = useState("");
  const [simpleLanguage, setSimpleLanguage] = useState(true);
  const [showDebug, setShowDebug] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<AnswerResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const piiMatches = useMemo(() => detectPii(question), [question]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!question.trim()) {
      return;
    }
    setIsLoading(true);
    setError(null);
    setCopied(false);
    try {
      const response = (await askQuestion({
        question,
        simpleLanguage
      })) as AnswerResult;
      setResult(response);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Sorunuz gönderilemedi.");
    } finally {
      setIsLoading(false);
    }
  }

  async function copyAnswer() {
    if (!result?.answer) {
      return;
    }
    await navigator.clipboard.writeText(result.answer);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <section className="grid gap-5 lg:grid-cols-[1.1fr,0.9fr]">
      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Soru Sor</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <PrivacyWarning
              visible={piiMatches.length > 0}
              message="Kişisel veri tespit edildi. Uygulama, admin’in belirlediği gizlilik moduna göre soruyu uyarır/redakte eder/engeller."
            />
            <form onSubmit={onSubmit} className="space-y-3">
              <Textarea
                placeholder="Örn: SGK iş göremezlik ödeneği başvurusu nasıl yapılır?"
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
              />
              <div className="flex flex-wrap items-center gap-5 text-sm">
                <label className="flex items-center gap-2">
                  <Switch checked={simpleLanguage} onCheckedChange={setSimpleLanguage} />
                  Basit Türkçe
                </label>
                <label className="flex items-center gap-2">
                  <Switch checked={showDebug} onCheckedChange={setShowDebug} />
                  Retrieval Debug
                </label>
              </div>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? "Cevap hazırlanıyor..." : "Soruyu Gönder"}
              </Button>
            </form>
            <div className="rounded-xl border border-border bg-muted/40 p-3 text-xs text-foreground/70">
              Gizlilik modu: <strong>{config?.piiMode ?? "..."}</strong> · No retention:{" "}
              <strong>{config?.noRetention ? "açık" : "kapalı"}</strong>
            </div>
            {error ? <p className="text-sm text-danger">{error}</p> : null}
          </CardContent>
        </Card>

        {result ? (
          <ErrorBoundary section="Yanıt">
          <Card className={result.status === "refused" ? "border-warning/60 bg-warning/5" : undefined}>
            <CardHeader>
              <CardTitle>{result.status === "answered" ? "Yanıt" : "Deterministik Ret"}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm leading-7 text-foreground/90">{result.answer}</p>
              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" size="sm" variant="secondary" onClick={copyAnswer}>
                  <Copy className="h-4 w-4" />
                  {copied ? "Kopyalandı" : "Yanıtı Kopyala"}
                </Button>
                <Badge>{result.status === "answered" ? "Grounded" : "Refused"}</Badge>
              </div>
              {result.limitations ? (
                <div className="rounded-xl border border-border bg-muted/60 p-3 text-xs text-foreground/75">
                  Sınırlamalar: {result.limitations}
                </div>
              ) : null}
              {result.status === "answered" && result.citations.length > 0 ? (
                <div className="grid gap-3">
                  {result.citations.map((citation) => (
                    <CitationCard
                      key={`${citation.url}-${citation.quote.slice(0, 20)}`}
                      title={citation.title}
                      institution={citation.institution}
                      url={citation.url}
                      quote={citation.quote}
                      freshness={citation.freshness}
                      fetchedAt={citation.fetchedAt}
                    />
                  ))}
                </div>
              ) : null}
              {showDebug && result.retrievalDebug ? (
                <div className="space-y-2 rounded-xl border border-border bg-muted/40 p-3 text-xs">
                  <p className="font-semibold">Retrieval Debug</p>
                  <p>shouldAnswer: {String(result.retrievalDebug.shouldAnswer)}</p>
                  {result.retrievalDebug.refusalReason ? <p>refusalReason: {result.retrievalDebug.refusalReason}</p> : null}
                  <div className="space-y-1">
                    {result.retrievalDebug.retrievedChunks.map((chunk, index) => (
                      <p key={`${chunk.url}-${index}`}>
                        {index + 1}. {chunk.score.toFixed(3)} · {chunk.title}
                      </p>
                    ))}
                  </div>
                </div>
              ) : null}
              <FeedbackButtons answerId={result.answerId} />
            </CardContent>
          </Card>
          </ErrorBoundary>
        ) : (
          <Card className="border-dashed border-border">
            <CardContent className="p-6 text-sm text-foreground/70">
              Soru gönderdiğinizde yanıt burada görünür. Yeterli aktif resmi kaynak bulunamazsa sistem otomatik olarak ret verir.
            </CardContent>
          </Card>
        )}
      </div>

      <div className="space-y-4">
        <ErrorBoundary section="Yanıt geçmişi">
        <Card>
          <CardHeader>
            <CardTitle>Son Yanıtlarım</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {(myHistory ?? []).map((item: any) => (
              <article key={item._id} className="rounded-xl border border-border bg-card p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <Badge>{item.status === "answered" ? "Cevaplandı" : "Reddedildi"}</Badge>
                  <span className="text-xs text-foreground/60">{formatDate(item.createdAt)}</span>
                </div>
                <p className="truncate text-sm font-semibold">{item.question}</p>
                <p className="mt-1 max-h-14 overflow-hidden text-xs text-foreground/75">{item.answer}</p>
              </article>
            ))}
            {myHistory && myHistory.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-4 text-sm text-foreground/70">
                Henüz soru geçmişi yok. İlk soruyu göndererek başlayabilirsiniz.
              </div>
            ) : null}
            {!myHistory ? (
              <div className="space-y-3">
                <SkeletonChatItem />
                <SkeletonChatItem />
                <SkeletonChatItem />
              </div>
            ) : null}
          </CardContent>
        </Card>
        </ErrorBoundary>
      </div>
    </section>
  );
}

