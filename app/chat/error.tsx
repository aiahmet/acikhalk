"use client";

import { useEffect } from "react";
import { ErrorPageContent } from "@/components/ui/error-page";

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ChatErrorPage({ error, reset }: ErrorPageProps) {
  useEffect(() => {
    console.error("[ChatError]", error);
  }, [error]);

  return (
    <ErrorPageContent
      error={error}
      reset={reset}
      title="Sohbet yüklenemedi"
      description="Sohbet sayfası yüklenirken bir hata oluştu. Lütfen tekrar deneyin."
    />
  );
}
