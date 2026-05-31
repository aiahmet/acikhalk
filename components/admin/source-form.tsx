"use client";

import { FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface SourceFormProps {
  onSubmit: (input: { name: string; institution: string; baseUrl: string }) => Promise<void>;
}

export function SourceForm({ onSubmit }: SourceFormProps) {
  const [name, setName] = useState("");
  const [institution, setInstitution] = useState("");
  const [baseUrl, setBaseUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim() || !institution.trim() || !baseUrl.trim()) {
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit({
        name: name.trim(),
        institution: institution.trim(),
        baseUrl: baseUrl.trim()
      });
      setName("");
      setInstitution("");
      setBaseUrl("");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Resmi Kaynak Ekle</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="grid gap-3">
          <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="Kaynak adı" />
          <Input value={institution} onChange={(event) => setInstitution(event.target.value)} placeholder="Kurum" />
          <Input value={baseUrl} onChange={(event) => setBaseUrl(event.target.value)} placeholder="https://..." />
          <Button type="submit" disabled={submitting}>
            {submitting ? "Ekleniyor..." : "Kaynağı Kaydet"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

