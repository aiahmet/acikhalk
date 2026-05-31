"use client";

import { useEffect } from "react";
import { ErrorPageContent } from "@/components/ui/error-page";

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function AdminErrorPage({ error, reset }: ErrorPageProps) {
  useEffect(() => {
    console.error("[AdminError]", error);
  }, [error]);

  return (
    <ErrorPageContent
      error={error}
      reset={reset}
      title="Admin paneli yüklenemedi"
      description="Admin paneli yüklenirken bir hata oluştu. Lütfen tekrar deneyin veya ortam değişkenlerini kontrol edin."
    />
  );
}
