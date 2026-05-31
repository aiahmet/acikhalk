"use client";

import { useEffect } from "react";
import { ErrorPageContent } from "@/components/ui/error-page";

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPage({ error, reset }: ErrorPageProps) {
  useEffect(() => {
    console.error("[RootError]", error);
  }, [error]);

  return (
    <ErrorPageContent
      error={error}
      reset={reset}
      title="Bir hata oluştu"
      description="Sayfa yüklenirken beklenmeyen bir hata oluştu. Lütfen tekrar deneyin."
    />
  );
}
