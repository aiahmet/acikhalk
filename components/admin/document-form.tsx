"use client";

import { FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface SourceOption {
  _id: string;
  name: string;
  institution: string;
}

interface DocumentFormProps {
  sources: SourceOption[];
  onManualSubmit: (input: {
    sourceId: string;
    title: string;
    url: string;
    content: string;
    publishedAt?: number;
  }) => Promise<void>;
  onUrlSubmit: (input: { sourceId: string; title: string; url: string; publishedAt?: number }) => Promise<void>;
}

export function DocumentForm({ sources, onManualSubmit, onUrlSubmit }: DocumentFormProps) {
  const [mode, setMode] = useState<"manual" | "url">("url");
  const [sourceId, setSourceId] = useState("");
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [publishedAt, setPublishedAt] = useState("");
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!sourceId || !title.trim() || !url.trim()) {
      return;
    }
    if (mode === "manual" && !content.trim()) {
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        sourceId,
        title: title.trim(),
        url: url.trim(),
        publishedAt: publishedAt ? new Date(publishedAt).getTime() : undefined
      };
      if (mode === "manual") {
        await onManualSubmit({
          ...payload,
          content: content.trim()
        });
      } else {
        await onUrlSubmit(payload);
      }
      setTitle("");
      setUrl("");
      setPublishedAt("");
      setContent("");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Doküman Ingestion</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="mb-3 flex items-center gap-2">
          <Button type="button" size="sm" variant={mode === "url" ? "default" : "secondary"} onClick={() => setMode("url")}>
            URL Ingestion
          </Button>
          <Button
            type="button"
            size="sm"
            variant={mode === "manual" ? "default" : "secondary"}
            onClick={() => setMode("manual")}
          >
            Manual Ingestion
          </Button>
        </div>
        <form onSubmit={handleSubmit} className="grid gap-3">
          <select
            className="h-10 rounded-xl border border-border bg-card px-3 text-sm"
            value={sourceId}
            onChange={(event) => setSourceId(event.target.value)}
          >
            <option value="">Kaynak seçin</option>
            {sources.map((source) => (
              <option key={source._id} value={source._id}>
                {source.institution} - {source.name}
              </option>
            ))}
          </select>
          <Input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Doküman başlığı" />
          <Input value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://resmi-kaynak.gov.tr/..." />
          <Input type="date" value={publishedAt} onChange={(event) => setPublishedAt(event.target.value)} />
          {mode === "manual" ? (
            <Textarea
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder="Kaynak metnini buraya yapıştırın"
              className="min-h-44"
            />
          ) : null}
          <Button type="submit" disabled={submitting}>
            {submitting
              ? "İşleniyor..."
              : mode === "manual"
                ? "Manual Dokümanı Kaydet + Ingest"
                : "URL'den Çek + Ingest"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

