import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { CATEGORY_IDS } from "./complaint";
import { runUnderstanding } from "./understand.server";

const str = z.string().max(600).nullable();

const inputSchema = z.object({
  lang: z.enum(["en", "kn", "hi"]),
  conversation: z
    .array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().min(1).max(2000) }))
    .min(1)
    .max(16),
  current: z.object({
    category: z.enum(CATEGORY_IDS as [string, ...string[]]).nullable(),
    description: z.string().max(2000).nullable(),
    state: str,
    city: str,
    locality: str,
    location: str,
    duration: str,
  }),
});

/** Sends the citizen's conversation to the AI model and returns validated, structured complaint details. */
export const understandComplaint = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => inputSchema.parse(data))
  .handler(async ({ data }) => {
    return runUnderstanding({
      lang: data.lang,
      conversation: data.conversation,
      current: { ...data.current, category: data.current.category as (typeof CATEGORY_IDS)[number] | null },
    });
  });
