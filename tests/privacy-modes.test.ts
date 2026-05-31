import { applyPiiHandlingMode, prepareQuestionForStorage } from "@/lib/privacy/pii";

describe("privacy modes", () => {
  const sample = "TC 12345678901 ve email test@example.com";

  it("off mode does not block or redact", () => {
    const result = applyPiiHandlingMode(sample, "off");
    expect(result.shouldBlock).toBe(false);
    expect(result.preparedText).toBe(sample);
  });

  it("warn mode returns warning", () => {
    const result = applyPiiHandlingMode(sample, "warn");
    expect(result.shouldBlock).toBe(false);
    expect(result.warning).toBeTruthy();
  });

  it("redact mode masks values", () => {
    const result = applyPiiHandlingMode(sample, "redact");
    expect(result.preparedText).toContain("[REDACTED_TC]");
    expect(result.preparedText).toContain("[REDACTED_EMAIL]");
  });

  it("block mode blocks when pii exists", () => {
    const result = applyPiiHandlingMode(sample, "block");
    expect(result.shouldBlock).toBe(true);
  });

  it("prepareQuestionForStorage masks in no-retention mode", () => {
    expect(prepareQuestionForStorage("soru", true, "off")).toBe("[NO_RETENTION]");
    expect(prepareQuestionForStorage("soru", true, "redact")).toBe("[NO_RETENTION_REDACTED]");
  });
});

