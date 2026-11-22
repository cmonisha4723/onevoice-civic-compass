import { GatewayError, generateResponse } from "@lovable.dev/ai-gateway";
import type { Lang } from "./i18n";
import {
  UNDERSTANDING_SCHEMA,
  buildInstructions,
  finalizeUnderstanding,
  type ComplaintFields,
  type RawUnderstanding,
  type Turn,
  type Understanding,
} from "./understanding";

export type UnderstandFailure = "not_configured" | "credits" | "rate_limited" | "unavailable" | "invalid_output";
export type UnderstandResult = { ok: true; result: Understanding } | { ok: false; reason: UnderstandFailure };

const MODEL = "openai/gpt-6-astra";

export async function runUnderstanding(input: {
  lang: Lang;
  conversation: Turn[];
  current: ComplaintFields;
}): Promise<UnderstandResult> {
  const known = JSON.stringify(input.current);
  try {
    const response = await generateResponse({
      model: MODEL,
      instructions: buildInstructions(input.lang),
      input: [
        ...input.conversation.map((t) => ({ role: t.role, content: t.text })),
        {
          role: "user" as const,
          content: `[System note, not from the citizen] Details already known or edited by the citizen: ${known}. Return the full updated JSON.`,
        },
      ],
      text: {
        format: { type: "json_schema", name: "complaint_understanding", strict: true, schema: UNDERSTANDING_SCHEMA },
      },
    });

    const message = response.output?.find((o) => o.type === "message");
    const part =
      message && "content" in message && Array.isArray(message.content)
        ? message.content.find((c) => c.type === "output_text")
        : undefined;
    const text = part && "text" in part ? part.text : null;
    if (!text) return { ok: false, reason: "invalid_output" };
    const raw = JSON.parse(text) as RawUnderstanding;
    return { ok: true, result: finalizeUnderstanding(raw, input.current) };
  } catch (error) {
    if (error instanceof GatewayError) {
      console.error("AI understanding failed", error.code, error.httpStatus, error.ids);
      switch (error.code) {
        case "configuration_error":
        case "authentication_error":
          return { ok: false, reason: "not_configured" };
        case "payment_required":
          return { ok: false, reason: "credits" };
        case "rate_limited":
          return { ok: false, reason: "rate_limited" };
        default:
          return { ok: false, reason: "unavailable" };
      }
    }
    if (error instanceof SyntaxError) return { ok: false, reason: "invalid_output" };
    console.error("AI understanding failed", error);
    return { ok: false, reason: "unavailable" };
  }
}
