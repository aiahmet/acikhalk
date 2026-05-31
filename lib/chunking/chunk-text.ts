export interface ChunkConfig {
  chunkSize: number;
  overlap: number;
}

export interface ChunkedText {
  text: string;
  tokenCount: number;
}

const defaultConfig: ChunkConfig = {
  chunkSize: 700,
  overlap: 120
};

function tokenize(text: string) {
  return text
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean);
}

export function chunkText(input: string, config: Partial<ChunkConfig> = {}) {
  const { chunkSize, overlap } = { ...defaultConfig, ...config };
  if (chunkSize < 1) {
    throw new Error("chunkSize must be greater than 0");
  }
  if (overlap >= chunkSize) {
    throw new Error("overlap must be smaller than chunkSize");
  }

  const tokens = tokenize(input);
  const chunks: ChunkedText[] = [];

  let start = 0;
  while (start < tokens.length) {
    const end = Math.min(start + chunkSize, tokens.length);
    const chunkTokens = tokens.slice(start, end);
    chunks.push({
      text: chunkTokens.join(" "),
      tokenCount: chunkTokens.length
    });
    if (end === tokens.length) {
      break;
    }
    start = end - overlap;
  }

  return chunks;
}

