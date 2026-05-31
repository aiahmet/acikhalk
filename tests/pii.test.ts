import { detectPii, redactSensitiveData } from "@/lib/privacy/pii";

describe("pii detection", () => {
  it("detects Turkish ID, email and phone", () => {
    const matches = detectPii("TC: 12345678901 email: deneme@example.com tel: 0555 123 45 67");
    expect(matches.some((item) => item.type === "tc_kimlik")).toBe(true);
    expect(matches.some((item) => item.type === "email")).toBe(true);
    expect(matches.some((item) => item.type === "phone")).toBe(true);
  });

  it("redacts sensitive values", () => {
    const text = redactSensitiveData("12345678901 test@example.com 05551234567");
    expect(text).toContain("[REDACTED_TC]");
    expect(text).toContain("[REDACTED_EMAIL]");
    expect(text).toContain("[REDACTED_PHONE]");
  });
});

