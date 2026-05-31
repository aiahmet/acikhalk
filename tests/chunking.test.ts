import { chunkText } from "@/lib/chunking/chunk-text";

describe("chunkText", () => {
  it("splits text into chunks with overlap", () => {
    const input = new Array(1500).fill("kelime").join(" ");
    const chunks = chunkText(input, {
      chunkSize: 700,
      overlap: 120
    });

    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks[0].tokenCount).toBeLessThanOrEqual(700);
    expect(chunks[1].text.split(" ").slice(0, 120).join(" ")).toBe(
      chunks[0].text.split(" ").slice(-120).join(" ")
    );
  });

  it("throws when overlap is invalid", () => {
    expect(() =>
      chunkText("a b c", {
        chunkSize: 5,
        overlap: 5
      })
    ).toThrow();
  });
});

