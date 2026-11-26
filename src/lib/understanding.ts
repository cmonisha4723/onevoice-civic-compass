/**
 * Pure, client-safe logic for AI complaint understanding: the structured-output schema,
 * the prompt, and deterministic post-processing (location validation, required-field checks,
 * department suggestion). The AI call itself lives in understand.server.ts.
 */
import { LANGS, type Lang } from "./i18n";
import { CATEGORY_IDS, STATES, citiesFor, suggestDepartment, type CategoryId } from "./complaint";

export type FieldId = "category" | "description" | "city" | "locality" | "location" | "duration";
export const ESSENTIAL_FIELDS: FieldId[] = ["category", "description", "city", "locality"];
export const OPTIONAL_FIELDS: FieldId[] = ["location", "duration"];

export interface Turn {
  role: "user" | "assistant";
  text: string;
}

export interface ComplaintFields {
  category: CategoryId | null;
  description: string | null;
  state: string | null;
  city: string | null;
  locality: string | null;
  location: string | null;
  duration: string | null;
}

/** Exact shape the model must return (strict JSON schema). */
export interface RawUnderstanding extends ComplaintFields {
  is_civic_complaint: boolean;
  needs_clarification: boolean;
  department: string | null;
  missing: FieldId[];
  follow_up_question: string | null;
}

export interface Understanding {
  fields: ComplaintFields;
  isCivicComplaint: boolean;
  needsClarification: boolean;
  missingEssential: FieldId[];
  missingOptional: FieldId[];
  department: string | null;
  departmentSource: "mapping" | "ai" | null;
  unsupportedCity: string | null;
  followUpQuestion: string | null;
  complete: boolean;
}

const nullable = (type: "string") => ({ type: [type, "null"] });

export const UNDERSTANDING_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "is_civic_complaint",
    "needs_clarification",
    "category",
    "description",
    "state",
    "city",
    "locality",
    "location",
    "duration",
    "department",
    "missing",
    "follow_up_question",
  ],
  properties: {
    is_civic_complaint: { type: "boolean" },
    needs_clarification: { type: "boolean" },
    category: { type: ["string", "null"], enum: [...CATEGORY_IDS, null] },
    description: nullable("string"),
    state: nullable("string"),
    city: nullable("string"),
    locality: nullable("string"),
    location: nullable("string"),
    duration: nullable("string"),
    department: nullable("string"),
    missing: {
      type: "array",
      items: { type: "string", enum: [...ESSENTIAL_FIELDS, ...OPTIONAL_FIELDS] },
    },
    follow_up_question: nullable("string"),
  },
} as const;

export function buildInstructions(lang: Lang): string {
  const language = LANGS.find((l) => l.id === lang)?.label ?? "English";
  const places = STATES.map((s) => `${s.name}: ${s.cities.join(", ")}`).join("\n");
  return `You are the complaint intake assistant for OneVoice India, a civic complaint helper for Indian citizens.
Citizens speak or type in Kannada, Hindi or English, often conversationally, mixing languages (e.g. Kanglish, Hinglish) or writing Indian languages in Latin script. Understand all of these.

Your job: read the whole conversation and return the complaint details as JSON matching the schema.

Supported categories (use the id):
- pothole: potholes and damaged roads
- garbage: garbage collection, overflowing bins, waste not picked up
- water: water supply problems (no water, low pressure, leaks, contamination)
- streetlight: streetlights not working, flickering or damaged

Rules:
1. Only use facts the citizen actually said. Never invent a locality, landmark, duration or city, and never assume a city from the language spoken (Kannada does not mean Bengaluru). Use null when not stated.
2. Category: set it only if the problem clearly fits one of the four. If the request is unrelated (e.g. a passport, a private dispute, chit-chat) set is_civic_complaint=false and category=null. If it is a civic issue but unclear which category, set needs_clarification=true and category=null. Never force a category.
3. Location: state and city must use the exact English names from this list when the citizen mentions them (map common names like Bangalore→Bengaluru, Mysore→Mysuru, Bombay→Mumbai, Gurgaon is not covered). If a city is clearly implied by a well-known locality (e.g. Jayanagar, Indiranagar, Koramangala → Bengaluru), you may fill the city and state. If the citizen names a city not in the list, put their city name in "city" anyway.
${places}
4. locality = neighbourhood, area or ward; location = exact spot or landmark (street, cross, main road, near a temple/bus stop, house number). Write place names in their common English spelling.
5. description: a short, faithful summary of the problem written in ${language}. duration: how long the problem has existed, written in ${language} (e.g. the citizen's "5 din se" → a ${language} phrase for "5 days").
6. department: the likely responsible civic department for this category and city, in English, or null. It is only a suggestion.
7. missing: list every field from [category, description, city, locality, location, duration] that is still unknown.
8. follow_up_question: if any of category, description, city or locality is missing, or the request needs clarification, ask exactly ONE short, polite, simple question in ${language} for the most important missing item (order: clarification/category, city, locality). If those are all known but location or duration is unknown AND you have not already asked about them in this conversation, ask once for both together. If the citizen said they don't know or skipped, do not ask again. Otherwise set follow_up_question=null.
9. Never ask for information the citizen already gave anywhere in the conversation. Never claim the complaint has been registered, sent or accepted by any authority.
10. For unrelated requests, the follow_up_question should politely explain in ${language} that OneVoice India currently helps only with potholes and roads, garbage, water supply and streetlights, and ask what civic problem they want to report.

Reply in ${language} for all citizen-facing text (description, duration, follow_up_question). Return JSON only.`;
}

/* ---------- Deterministic post-processing ---------- */

const CITY_ALIASES: Record<string, string> = {
  bangalore: "Bengaluru",
  bengaluru: "Bengaluru",
  "ಬೆಂಗಳೂರು": "Bengaluru",
  "बेंगलुरु": "Bengaluru",
  "बैंगलोर": "Bengaluru",
  mysore: "Mysuru",
  "ಮೈಸೂರು": "Mysuru",
  mangalore: "Mangaluru",
  "ಮಂಗಳೂರು": "Mangaluru",
  hubli: "Hubballi-Dharwad",
  hubballi: "Hubballi-Dharwad",
  dharwad: "Hubballi-Dharwad",
  belgaum: "Belagavi",
  gulbarga: "Kalaburagi",
  bombay: "Mumbai",
  "मुंबई": "Mumbai",
  madras: "Chennai",
  delhi: "New Delhi",
  "दिल्ली": "New Delhi",
  "नई दिल्ली": "New Delhi",
  trivandrum: "Thiruvananthapuram",
  cochin: "Kochi",
  "हैदराबाद": "Hyderabad",
};

const ALL_CITIES = STATES.flatMap((s) => s.cities.map((c) => ({ city: c, state: s.name })));

export function normaliseCity(input: string | null): { city: string; state: string } | null {
  if (!input) return null;
  const key = input.trim().toLowerCase();
  if (!key) return null;
  const alias = CITY_ALIASES[key];
  const name = alias ?? ALL_CITIES.find((c) => c.city.toLowerCase() === key)?.city;
  return ALL_CITIES.find((c) => c.city === name) ?? null;
}

export function normaliseState(input: string | null): string | null {
  if (!input) return null;
  const key = input.trim().toLowerCase();
  return STATES.find((s) => s.name.toLowerCase() === key)?.name ?? null;
}

const clean = (v: string | null | undefined): string | null => {
  const s = (v ?? "").trim();
  return s ? s.slice(0, 600) : null;
};

/**
 * Merge the model output with what we already know, validate locations against the supported
 * list, and decide what is still missing. Values the model drops are kept from `previous`.
 */
export function finalizeUnderstanding(raw: RawUnderstanding, previous: ComplaintFields): Understanding {
  const pick = (k: keyof ComplaintFields) => clean(raw[k] as string | null) ?? clean(previous[k] as string | null);

  const category =
    raw.category && CATEGORY_IDS.includes(raw.category) ? raw.category : raw.is_civic_complaint ? previous.category : null;

  let unsupportedCity: string | null = null;
  const rawCity = clean(raw.city);
  const cityMatch = normaliseCity(rawCity) ?? normaliseCity(previous.city);
  if (rawCity && !normaliseCity(rawCity)) unsupportedCity = rawCity;

  let state = normaliseState(raw.state) ?? normaliseState(previous.state);
  let city: string | null = null;
  if (cityMatch && !unsupportedCity) {
    city = cityMatch.city;
    state = cityMatch.state; // city decides the state
  } else if (state && !citiesFor(state).length) state = null;

  const fields: ComplaintFields = {
    category,
    description: pick("description"),
    state,
    city,
    locality: pick("locality"),
    location: pick("location"),
    duration: pick("duration"),
  };

  const missingEssential = ESSENTIAL_FIELDS.filter((f) => {
    if (f === "description") return (fields.description ?? "").length < 10;
    return !fields[f as keyof ComplaintFields];
  });
  const missingOptional = OPTIONAL_FIELDS.filter((f) => !fields[f as keyof ComplaintFields]);

  const mapped = suggestDepartment(fields.category, fields.city ?? "");
  const aiDept = clean(raw.department);
  const department = fields.city && mapped ? mapped : fields.category ? aiDept : null;

  const isCivicComplaint = raw.is_civic_complaint;
  const needsClarification = !isCivicComplaint || (raw.needs_clarification && !fields.category);
  const complete = isCivicComplaint && !needsClarification && missingEssential.length === 0;

  return {
    fields,
    isCivicComplaint,
    needsClarification,
    missingEssential,
    missingOptional,
    department,
    departmentSource: department ? (department === mapped ? "mapping" : "ai") : null,
    unsupportedCity,
    followUpQuestion: clean(raw.follow_up_question),
    complete,
  };
}

export type UnderstandFailure = "not_configured" | "credits" | "rate_limited" | "unavailable" | "invalid_output";
