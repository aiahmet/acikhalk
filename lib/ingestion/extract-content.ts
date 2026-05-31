export type ExtractionMethod = "manual" | "url" | "pdf";
export type IngestionState = "pending" | "fetching" | "extracting" | "chunking" | "embedding" | "completed" | "failed";

export interface ExtractedContent {
  rawContent: string;
  cleanedContent: string;
  extractionMethod: ExtractionMethod;
  contentType: string;
}

const removableTagPattern = /<(script|style|noscript|svg|form|nav|footer|header|aside)[^>]*>[\s\S]*?<\/\1>/gi;
const commentPattern = /<!--[\s\S]*?-->/g;
const tagPattern = /<[^>]+>/g;

const htmlEntityMap: Record<string, string> = {
  "&nbsp;": " ",
  "&amp;": "&",
  "&quot;": '"',
  "&apos;": "'",
  "&lt;": "<",
  "&gt;": ">"
};

function decodeHtmlEntities(value: string) {
  let decoded = value;
  for (const [entity, replacement] of Object.entries(htmlEntityMap)) {
    decoded = decoded.split(entity).join(replacement);
  }
  return decoded;
}

function normalizeWhitespace(value: string) {
  return value
    .replace(/\u00a0/g, " ")
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function pickReadableHtmlRegion(html: string) {
  const candidates = [
    /<main[^>]*>([\s\S]*?)<\/main>/i,
    /<article[^>]*>([\s\S]*?)<\/article>/i,
    /<body[^>]*>([\s\S]*?)<\/body>/i
  ];
  for (const pattern of candidates) {
    const match = html.match(pattern);
    if (match?.[1]) {
      return match[1];
    }
  }
  return html;
}

export function extractReadableText(rawContent: string, contentType: string) {
  const looksLikeHtml = contentType.includes("html") || /<html|<body|<main|<article/i.test(rawContent);
  if (!looksLikeHtml) {
    return normalizeWhitespace(rawContent);
  }

  const narrowed = pickReadableHtmlRegion(rawContent);
  const withoutNoise = narrowed.replace(removableTagPattern, " ");
  const withoutComments = withoutNoise.replace(commentPattern, " ");
  const noTags = withoutComments.replace(tagPattern, " ");
  const decoded = decodeHtmlEntities(noTags);

  return normalizeWhitespace(decoded);
}

export async function fetchAndExtractUrl(url: string): Promise<ExtractedContent> {
  const response = await fetch(url, {
    method: "GET",
    redirect: "follow",
    headers: {
      "User-Agent": "AcikHakBot/0.2 (+https://acikhak.local)"
    }
  });

  if (!response.ok) {
    throw new Error(`URL fetch başarısız (${response.status})`);
  }

  const contentType = response.headers.get("content-type")?.toLowerCase() ?? "text/plain";
  const rawContent = await response.text();

  if (!rawContent.trim()) {
    throw new Error("URL içeriği boş döndü.");
  }

  if (contentType.includes("pdf")) {
    throw new Error("PDF extraction henüz etkin değil. Lütfen manuel içerik ya da HTML URL kullanın.");
  }

  const cleanedContent = extractReadableText(rawContent, contentType);
  if (!cleanedContent.trim()) {
    throw new Error("Temizlenmiş içerik boş kaldı.");
  }

  return {
    rawContent,
    cleanedContent,
    extractionMethod: "url",
    contentType
  };
}

export function normalizeExtractedContent(input: string) {
  return normalizeWhitespace(input);
}
