"use client";

import { useEffect } from "react";
import { ErrorPageContent } from "@/components/ui/error-page";

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function EvalsErrorPage({ error, reset }: ErrorPageProps) {
  useEffect(() => {
    console.error("[EvalsError]", error);
  }, [error]);

  return (
    <ErrorPageContent
      error={error}
      reset={reset}
      title="Eval dashboard yüklenemedi"
      description="Eval dashboard yüklenirken bir hata oluştu. Lütfen tekrar deneyin."
    />
  );
}
