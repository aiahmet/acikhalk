import { defaultAnswerModel } from "@/lib/llm/models";
import { ACIKHAK_SYSTEM_PROMPT, buildGroundedPrompt } from "@/lib/llm/prompts";
import { GroundedAnswer, GroundedAnswerParseResult, RetrievedChunkForLlm } from "@/lib/llm/types";

const OPENROUTER_CHAT_URL = "https://openrouter.ai/api/v1/chat/completions";

function safeJsonParse(raw: string): GroundedAnswerParseResult {
  try {
    const parsed = JSON.parse(raw) as Partial<GroundedAnswer>;
    const status = parsed.status === "answered" || parsed.status === "refused" ? parsed.status : "refused";
    const citations = Array.isArray(parsed.citations)
      ? parsed.citations
          .map((citation: any) => ({
            chunkId: String(citation?.chunkId ?? ""),
            title: String(citation?.title ?? ""),
            institution: String(citation?.institution ?? ""),
            url: String(citation?.url ?? ""),
            quote: String(citation?.quote ?? "")
          }))
          .filter((citation: { chunkId: string }) => citation.chunkId.length > 0)
      : [];
    return {
      parsed: {
        status,
        answer: typeof parsed.answer === "string" ? parsed.answer : "",
        citations,
        limitations: typeof parsed.limitations === "string" ? parsed.limitations : ""
      },
      jsonValid: true
    };
  } catch {
    return {
      parsed: {
        status: "refused",
        answer: "Yeterli resmi kaynak bulunamadığı için kesin bir yanıt veremiyorum.",
        citations: [],
        limitations: "Model çıktısı JSON formatında alınamadı."
      },
      jsonValid: false
    };
  }
}

export async function generateGroundedAnswer(question: string, chunks: RetrievedChunkForLlm[], simpleLanguage: boolean) {
  if (chunks.length === 0) {
    return {
      parsed: {
        status: "refused",
        answer: "Bu soruyu destekleyecek yeterli resmi kaynak bulamadım.",
        citations: [],
        limitations: "Retrieval aşamasında uygun kaynak bulunamadı."
      },
      jsonValid: true
    } satisfies GroundedAnswerParseResult;
  }

  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY is missing");
  }

  const response = await fetch(OPENROUTER_CHAT_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: defaultAnswerModel,
      temperature: 0.1,
      response_format: {
        type: "json_object"
      },
      messages: [
        {
          role: "system",
          content: ACIKHAK_SYSTEM_PROMPT
        },
        {
          role: "user",
          content: buildGroundedPrompt(question, chunks, simpleLanguage)
        }
      ]
    })
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(`OpenRouter chat request failed: ${message}`);
  }

  const payload = (await response.json()) as {
    choices?: Array<{
      message?: {
        content?: string;
      };
    }>;
  };

  const raw = payload.choices?.[0]?.message?.content;
  if (!raw) {
    return {
      parsed: {
        status: "refused",
        answer: "Kaynaklara dayanarak kesin bir yanıt üretemedim.",
        citations: [],
        limitations: "Model boş yanıt döndürdü."
      },
      jsonValid: false
    };
  }

  const parseResult = safeJsonParse(raw);
  if (parseResult.parsed.status === "answered" && parseResult.parsed.citations.length === 0) {
    return {
      parsed: {
        status: "refused",
        answer: "Atıf üretilemediği için yanıtı paylaşamıyorum.",
        citations: [],
        limitations: "Model cevabı atıfsız döndürdü."
      },
      jsonValid: false
    };
  }
  return parseResult;
}
