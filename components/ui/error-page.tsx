"use client";

import { AlertTriangle, RefreshCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export interface ErrorPageContentProps {
  /** The error object from Next.js error boundary */
  error: Error & { digest?: string };
  /** Reset function from Next.js error boundary */
  reset: () => void;
  /** Card title shown in the error UI */
  title: string;
  /** Descriptive message shown below the title */
  description: string;
}

export function ErrorPageContent({
  error,
  reset,
  title,
  description,
}: ErrorPageContentProps) {
  return (
    <section className="flex items-center justify-center py-20">
      <Card className="mx-auto max-w-lg border-danger/30 bg-card text-center">
        <CardHeader>
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-danger/10">
            <AlertTriangle className="h-6 w-6 text-danger" />
          </div>
          <CardTitle className="mt-3">{title}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-foreground/70">{description}</p>
          <details className="text-left">
            <summary className="cursor-pointer text-xs text-foreground/50 hover:text-foreground/70">
              Hata detayı
            </summary>
            <pre className="mt-2 max-h-32 overflow-auto rounded-lg border border-border bg-muted/40 p-3 text-xs text-danger/80">
              {error.message}
              {error.digest ? `\nDigest: ${error.digest}` : ""}
            </pre>
          </details>
          <div className="flex justify-center gap-3">
            <Button variant="secondary" size="sm" onClick={() => window.location.reload()}>
              <RefreshCcw className="h-4 w-4" />
              Sayfayı Yenile
            </Button>
            <Button size="sm" onClick={reset}>
              Tekrar Dene
            </Button>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
