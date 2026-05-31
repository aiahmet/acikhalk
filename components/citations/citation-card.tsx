import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface CitationCardProps {
  title: string;
  institution: string;
  url: string;
  quote: string;
  freshness?: "Fresh" | "Changed" | "Outdated" | "Fetch failed" | "Unknown";
  fetchedAt?: number;
}

export function CitationCard({ title, institution, url, quote, freshness = "Unknown", fetchedAt }: CitationCardProps) {
  return (
    <Card className="rounded-xl border-border/80">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge>{institution}</Badge>
          <Badge>{freshness}</Badge>
          {fetchedAt ? <span className="text-xs text-foreground/70">{new Date(fetchedAt).toLocaleDateString("tr-TR")}</span> : null}
        </div>
        <p className="text-sm text-foreground/80">{quote}</p>
        <a href={url} target="_blank" rel="noreferrer" className="block text-sm font-semibold text-accent hover:underline">
          Kaynağı Aç
        </a>
      </CardContent>
    </Card>
  );
}
