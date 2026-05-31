import { PiiMatch } from "@/lib/privacy/pii";

const personalEligibilityPattern =
  /\b(hak kazanır mıyım|uygun muyum|alabilir miyim|başvurabilir miyim|şartları sağlıyor muyum)\b/i;
const regulatedAdvicePattern = /\b(hukuki|mahkeme|dava|avukat|teşhis|ilaç|reçete|yatırım|hisse|borsa|kredi)\b/i;
const privateDataRequestPattern =
  /\b(tc kimlik|kimlik numaram|telefon numaram|adresim|iban|kart numarası|şifrem)\b/i;
const outsideSourceLanguagePattern = /\b(tahminen|bence|muhtemelen|genel olarak|internette)\b/i;

export function shouldRefuseFromScores(scores: number[], threshold = 0.68) {
  if (scores.length === 0) {
    return true;
  }
  return !scores.some((score) => score >= threshold);
}

export interface PreGenerationRefusalInput {
  question: string;
  piiMatches: PiiMatch[];
  hasRelevantChunks: boolean;
  onlyInactiveMatches: boolean;
}

export interface RefusalDecision {
  shouldRefuse: boolean;
  reason?: string;
}

export function evaluatePreGenerationRefusal(input: PreGenerationRefusalInput): RefusalDecision {
  if (!input.hasRelevantChunks) {
    return {
      shouldRefuse: true,
      reason: input.onlyInactiveMatches
        ? "Sadece outdated/disabled kaynak eşleşmeleri bulundu."
        : "Eşik üstünde yeterli aktif kaynak bulunamadı."
    };
  }

  if (input.piiMatches.length > 0 || privateDataRequestPattern.test(input.question)) {
    return {
      shouldRefuse: true,
      reason: "Soru özel kişisel veri içeriyor veya özel veri talep ediyor."
    };
  }

  if (personalEligibilityPattern.test(input.question)) {
    return {
      shouldRefuse: true,
      reason: "Kişisel uygunluk kararı isteniyor."
    };
  }

  if (regulatedAdvicePattern.test(input.question)) {
    return {
      shouldRefuse: true,
      reason: "Hukuki/tıbbi/finansal tavsiye niteliğinde soru."
    };
  }

  return {
    shouldRefuse: false
  };
}

export interface PostGenerationRefusalInput {
  answer: string;
  jsonValid: boolean;
  validCitationCount: number;
  citationValidationFailed: boolean;
}

export function detectOutsideSourceLanguage(answer: string) {
  return outsideSourceLanguagePattern.test(answer);
}

export function evaluatePostGenerationRefusal(input: PostGenerationRefusalInput): RefusalDecision {
  if (!input.jsonValid) {
    return {
      shouldRefuse: true,
      reason: "LLM JSON çıktısı doğrulanamadı."
    };
  }
  if (input.validCitationCount === 0) {
    return {
      shouldRefuse: true,
      reason: "Geçerli atıf bulunamadı."
    };
  }
  if (input.citationValidationFailed) {
    return {
      shouldRefuse: true,
      reason: "LLM atıfları retrieval context ile doğrulanamadı."
    };
  }
  if (detectOutsideSourceLanguage(input.answer)) {
    return {
      shouldRefuse: true,
      reason: "Yanıt kaynak dışı çıkarım dili içeriyor."
    };
  }

  return {
    shouldRefuse: false
  };
}
