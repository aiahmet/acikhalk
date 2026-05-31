import { shouldRefuseFromScores } from "@/lib/llm/refusal";

describe("refusal threshold", () => {
  it("refuses when no chunks are present", () => {
    expect(shouldRefuseFromScores([])).toBe(true);
  });

  it("refuses when all chunks are below threshold", () => {
    expect(shouldRefuseFromScores([0.2, 0.4, 0.61], 0.62)).toBe(true);
  });

  it("answers when at least one chunk is above threshold", () => {
    expect(shouldRefuseFromScores([0.55, 0.72], 0.62)).toBe(false);
  });
});

