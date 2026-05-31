const tcKimlikRegex = /\b[1-9]\d{10}\b/g;
const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
const phoneRegex = /(?:\+90|0)?\s*5\d{2}[\s.-]?\d{3}[\s.-]?\d{2}[\s.-]?\d{2}\b/g;
const addressRegex = /\b(mahalle|sokak|cadde|apartman|no:|daire)\b/i;

export type PiiMatchType = "tc_kimlik" | "email" | "phone" | "address_like";
export type PiiHandlingMode = "off" | "warn" | "redact" | "block";

export interface PiiMatch {
  type: PiiMatchType;
  value: string;
}

export interface PiiHandlingResult {
  mode: PiiHandlingMode;
  shouldBlock: boolean;
  warning: string | null;
  matches: PiiMatch[];
  preparedText: string;
}

export function detectPii(text: string): PiiMatch[] {
  const matches: PiiMatch[] = [];

  for (const value of text.match(tcKimlikRegex) ?? []) {
    matches.push({ type: "tc_kimlik", value });
  }
  for (const value of text.match(emailRegex) ?? []) {
    matches.push({ type: "email", value });
  }
  for (const value of text.match(phoneRegex) ?? []) {
    matches.push({ type: "phone", value });
  }
  if (addressRegex.test(text)) {
    matches.push({ type: "address_like", value: "Adres benzeri ifade" });
  }
  return matches;
}

export function hasSensitiveData(text: string) {
  return detectPii(text).length > 0;
}

export function redactSensitiveData(text: string) {
  return text
    .replace(emailRegex, "[REDACTED_EMAIL]")
    .replace(phoneRegex, "[REDACTED_PHONE]")
    .replace(tcKimlikRegex, "[REDACTED_TC]");
}

export function applyPiiHandlingMode(text: string, mode: PiiHandlingMode): PiiHandlingResult {
  const matches = detectPii(text);
  if (mode === "off") {
    return {
      mode,
      shouldBlock: false,
      warning: null,
      matches,
      preparedText: text
    };
  }

  if (mode === "warn") {
    return {
      mode,
      shouldBlock: false,
      warning: matches.length > 0 ? "Soruda kişisel veri benzeri içerik tespit edildi." : null,
      matches,
      preparedText: text
    };
  }

  if (mode === "redact") {
    return {
      mode,
      shouldBlock: false,
      warning: matches.length > 0 ? "Sorudaki kişisel veriler redakte edildi." : null,
      matches,
      preparedText: matches.length > 0 ? redactSensitiveData(text) : text
    };
  }

  return {
    mode,
    shouldBlock: matches.length > 0,
    warning: matches.length > 0 ? "Soruda kişisel veri tespit edildiği için işlem engellendi." : null,
    matches,
    preparedText: text
  };
}

export function prepareQuestionForStorage(question: string, noRetention: boolean, mode: PiiHandlingMode) {
  if (!noRetention) {
    return mode === "redact" ? redactSensitiveData(question) : question;
  }
  if (mode === "off") {
    return "[NO_RETENTION]";
  }
  return "[NO_RETENTION_REDACTED]";
}
