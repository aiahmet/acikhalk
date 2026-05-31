import { action } from "./_generated/server";
import { v } from "convex/values";
import { applyPiiHandlingMode, detectPii, redactSensitiveData } from "../lib/privacy/pii";
import { requireIdentity } from "./lib/auth";

export const inspectQuestion = action({
  args: {
    text: v.string(),
    redact: v.optional(v.boolean()),
    mode: v.optional(v.union(v.literal("off"), v.literal("warn"), v.literal("redact"), v.literal("block")))
  },
  handler: async (ctx, args) => {
    await requireIdentity(ctx);
    const modeResult = applyPiiHandlingMode(args.text, args.mode ?? "warn");
    const matches = detectPii(args.text);
    return {
      matches,
      mode: modeResult.mode,
      shouldBlock: modeResult.shouldBlock,
      warning: modeResult.warning,
      redactedText: args.redact ? redactSensitiveData(args.text) : args.text
    };
  }
});
