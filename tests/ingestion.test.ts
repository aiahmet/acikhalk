import { extractReadableText, fetchAndExtractUrl, normalizeExtractedContent } from "@/lib/ingestion/extract-content";

describe("ingestion extraction", () => {
  it("removes noisy html sections and normalizes whitespace", () => {
    const raw = `
      <html>
        <body>
          <header>Başlık Menüsü</header>
          <main>
            <h1>Destek Programı</h1>
            <p> Başvuru   tarihi   1 Haziran. </p>
          </main>
          <footer>Alt bilgi</footer>
        </body>
      </html>
    `;

    const text = extractReadableText(raw, "text/html");
    expect(text).toContain("Destek Programı");
    expect(text).toContain("Başvuru tarihi 1 Haziran.");
    expect(text).not.toContain("Alt bilgi");
    expect(text).not.toContain("Başlık Menüsü");
  });

  it("keeps plain text content readable", () => {
    const text = extractReadableText("A   B\n\n\nC", "text/plain");
    expect(text).toBe("A B\n\nC");
  });

  it("normalizes extracted content", () => {
    expect(normalizeExtractedContent("  a   b   \n\n\n c ")).toBe("a b\n\nc");
  });

  it("throws on failed fetch", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        headers: { get: () => "text/html" },
        text: async () => "err"
      })
    );

    await expect(fetchAndExtractUrl("https://example.com")).rejects.toThrow("URL fetch başarısız");
  });

  it("throws on pdf sources", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        headers: { get: () => "application/pdf" },
        text: async () => "%PDF-1.6"
      })
    );

    await expect(fetchAndExtractUrl("https://example.com/file.pdf")).rejects.toThrow("PDF extraction");
  });

  it("fetches and extracts html", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        headers: { get: () => "text/html; charset=utf-8" },
        text: async () => "<html><body><main><p>Resmi içerik</p></main></body></html>"
      })
    );

    const result = await fetchAndExtractUrl("https://example.com");
    expect(result.extractionMethod).toBe("url");
    expect(result.cleanedContent).toContain("Resmi içerik");
  });
});
