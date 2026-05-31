"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle, RefreshCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface ErrorBoundaryProps {
  children: ReactNode;
  /** Optional label shown in the error card title */
  section?: string;
  /** Custom fallback render; overrides the default card UI */
  fallback?: (error: Error, reset: () => void) => ReactNode;
  /** Called when the boundary catches an error */
  onError?: (error: Error, info: ErrorInfo) => void;
}

interface ErrorBoundaryState {
  error: Error | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (this.props.onError) {
      this.props.onError(error, info);
    }
    console.error("[ErrorBoundary]", error, info.componentStack);
  }

  handleReset = () => {
    this.setState({ error: null });
  };

  render() {
    if (this.state.error) {
      if (this.props.fallback) {
        return this.props.fallback(this.state.error, this.handleReset);
      }

      return (
        <Card className="mx-auto max-w-lg border-danger/30 bg-card text-center">
          <CardHeader>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-danger/10">
              <AlertTriangle className="h-6 w-6 text-danger" />
            </div>
            <CardTitle className="mt-3">
              {this.props.section ? `${this.props.section} yüklenemedi` : "Bir hata oluştu"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-foreground/70">
              Beklenmeyen bir hata oluştu. Sayfayı yenilemeyi veya tekrar denemeyi deneyebilirsiniz.
            </p>
            <details className="text-left">
              <summary className="cursor-pointer text-xs text-foreground/50 hover:text-foreground/70">
                Hata detayı
              </summary>
              <pre className="mt-2 max-h-32 overflow-auto rounded-lg border border-border bg-muted/40 p-3 text-xs text-danger/80">
                {this.state.error.message}
              </pre>
            </details>
            <div className="flex justify-center gap-3">
              <Button variant="secondary" size="sm" onClick={() => window.location.reload()}>
                <RefreshCcw className="h-4 w-4" />
                Sayfayı Yenile
              </Button>
              <Button size="sm" onClick={this.handleReset}>
                Tekrar Dene
              </Button>
            </div>
          </CardContent>
        </Card>
      );
    }

    return this.props.children;
  }
}
