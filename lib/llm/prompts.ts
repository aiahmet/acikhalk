import { RetrievedChunkForLlm } from "@/lib/llm/types";

export const ACIKHAK_SYSTEM_PROMPT = `
You are AçıkHak, a public-service information assistant.

Answer only using the provided official source excerpts.
Do not use outside knowledge.
Do not guess.
Do not make legal, financial, medical, or eligibility decisions.
If the excerpts are insufficient, refuse.
Every citation must map to a provided chunkId.
Always cite source title, institution, URL, and date when available.
Use simple Turkish.
`;

export function buildGroundedPrompt(question: string, chunks: RetrievedChunkForLlm[], simpleLanguage: boolean) {
  const citedContext = chunks
    .map((chunk, index) => {
      const date = new Date(chunk.fetchedAt).toISOString().slice(0, 10);
      return [
        `Kaynak-${index + 1}:`,
        `ChunkID: ${chunk.chunkId}`,
        `Başlık: ${chunk.title}`,
        `Kurum: ${chunk.institution}`,
        `URL: ${chunk.url}`,
        `Tarih: ${date}`,
        `Alıntı: ${chunk.quote}`
      ].join("\n");
    })
    .join("\n\n");

  return `
Soru:
${question}

Dil ayarı:
${simpleLanguage ? "Basit Türkçe kullan." : "Normal Türkçe kullan."}

Verilen kaynak parçaları:
${citedContext}

Sadece aşağıdaki JSON şemasına uygun cevap ver:
{
  "status": "answered" | "refused",
  "answer": "string",
  "citations": [
    {
      "chunkId": "string",
      "title": "string",
      "institution": "string",
      "url": "string",
      "quote": "string"
    }
  ],
  "limitations": "string"
}
`;
}
