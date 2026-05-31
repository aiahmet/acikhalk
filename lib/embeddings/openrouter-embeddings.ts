const OPENROUTER_EMBEDDINGS_URL = "https://openrouter.ai/api/v1/embeddings";

interface EmbeddingResponse {
  data: Array<{
    embedding: number[];
  }>;
}

export async function createEmbedding(input: string) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY is missing");
  }

  const model = process.env.OPENROUTER_EMBEDDING_MODEL ?? "text-embedding-3-small";
  const response = await fetch(OPENROUTER_EMBEDDINGS_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model,
      input
    })
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(`Embedding request failed: ${message}`);
  }

  const payload = (await response.json()) as EmbeddingResponse;
  const embedding = payload.data[0]?.embedding;
  if (!embedding) {
    throw new Error("Embedding response did not include a vector");
  }
  return embedding;
}

