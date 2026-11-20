import type { Lang, TKey } from "./i18n";

export type CategoryId = "pothole" | "garbage" | "water" | "streetlight";
export const CATEGORY_IDS: CategoryId[] = ["pothole", "garbage", "water", "streetlight"];

export type StatusId = "registered" | "assigned" | "in_progress" | "resolved";
export const STATUS_FLOW: StatusId[] = ["registered", "assigned", "in_progress", "resolved"];

export interface Draft {
  category: CategoryId | null;
  description: string;
  state: string;
  city: string;
  locality: string;
  location: string;
  language: Lang;
  inputMode: "voice" | "text";
  autoFilled: boolean;
}

export interface TimelineEvent {
  status: StatusId;
  at: string; // ISO date
  note: string;
}

export interface Complaint extends Omit<Draft, "category" | "autoFilled"> {
  reference: string;
  category: CategoryId;
  department: string;
  createdAt: string;
  status: StatusId;
  timeline: TimelineEvent[];
  demo: true;
}

export const emptyDraft = (language: Lang = "en"): Draft => ({
  category: null,
  description: "",
  state: "Karnataka",
  city: "Bengaluru",
  locality: "",
  location: "",
  language,
  inputMode: "text",
  autoFilled: false,
});

/* ---------- Locations ---------- */

export const STATES: { name: string; code: string; cities: string[] }[] = [
  {
    name: "Karnataka",
    code: "KA",
    cities: ["Bengaluru", "Mysuru", "Mangaluru", "Hubballi-Dharwad", "Belagavi", "Kalaburagi"],
  },
  { name: "Tamil Nadu", code: "TN", cities: ["Chennai", "Coimbatore", "Madurai"] },
  { name: "Maharashtra", code: "MH", cities: ["Mumbai", "Pune", "Nagpur"] },
  { name: "Telangana", code: "TS", cities: ["Hyderabad", "Warangal"] },
  { name: "Kerala", code: "KL", cities: ["Kochi", "Thiruvananthapuram"] },
  { name: "Delhi", code: "DL", cities: ["New Delhi"] },
];

export function citiesFor(state: string): string[] {
  return STATES.find((s) => s.name === state)?.cities ?? [];
}

const CIVIC_BODY: Record<string, string> = {
  Bengaluru: "Greater Bengaluru Authority",
  Mysuru: "Mysuru City Corporation",
  Mangaluru: "Mangaluru City Corporation",
  "Hubballi-Dharwad": "Hubballi-Dharwad Municipal Corporation",
  Belagavi: "Belagavi City Corporation",
  Kalaburagi: "Kalaburagi City Corporation",
  Chennai: "Greater Chennai Corporation",
  Coimbatore: "Coimbatore City Municipal Corporation",
  Madurai: "Madurai City Municipal Corporation",
  Mumbai: "Brihanmumbai Municipal Corporation",
  Pune: "Pune Municipal Corporation",
  Nagpur: "Nagpur Municipal Corporation",
  Hyderabad: "Greater Hyderabad Municipal Corporation",
  Warangal: "Greater Warangal Municipal Corporation",
  Kochi: "Kochi Municipal Corporation",
  Thiruvananthapuram: "Thiruvananthapuram Corporation",
  "New Delhi": "Municipal Corporation of Delhi",
};

const OVERRIDES: Record<string, Partial<Record<CategoryId, string>>> = {
  Bengaluru: {
    garbage: "Bengaluru Solid Waste Management Ltd (BSWML)",
    water: "Bengaluru Water Supply & Sewerage Board (BWSSB)",
  },
  Hyderabad: { water: "Hyderabad Metropolitan Water Supply & Sewerage Board (HMWSSB)" },
  Chennai: { water: "Chennai Metropolitan Water Supply & Sewerage Board (CMWSSB)" },
  "New Delhi": { water: "Delhi Jal Board" },
};

const DEPT_SUFFIX: Record<CategoryId, string> = {
  pothole: "Roads & Infrastructure",
  garbage: "Solid Waste Management",
  water: "Water Supply",
  streetlight: "Electrical (Streetlights)",
};

/** Rule-based suggestion only (no AI): category + city -> responsible department. */
export function suggestDepartment(category: CategoryId | null, city: string): string | null {
  if (!category || !city) return null;
  const override = OVERRIDES[city]?.[category];
  if (override) return override;
  const body = CIVIC_BODY[city] ?? `${city} Municipal Corporation`;
  return `${body} · ${DEPT_SUFFIX[category]}`;
}

/* ---------- Keyword-based category suggestion ---------- */

const KEYWORDS: Record<CategoryId, string[]> = {
  pothole: ["pothole", "road", "crater", "pit", "ಗುಂಡಿ", "ರಸ್ತೆ"],
  garbage: ["garbage", "waste", "trash", "dustbin", "bin", "ಕಸ", "ತ್ಯಾಜ್ಯ", "ತೊಟ್ಟಿ"],
  water: ["water", "tanker", "pipeline", "tap", "leak", "ನೀರು", "ಟ್ಯಾಂಕರ್", "ಪೈಪ್"],
  streetlight: ["streetlight", "street light", "lamp", "dark", "light", "ಬೀದಿ ದೀಪ", "ದೀಪ", "ಕತ್ತಲ"],
};

export function suggestCategory(text: string): CategoryId | null {
  const lower = text.toLowerCase();
  let best: CategoryId | null = null;
  let bestScore = 0;
  for (const id of CATEGORY_IDS) {
    const score = KEYWORDS[id].filter((k) => lower.includes(k)).length;
    if (score > bestScore) {
      best = id;
      bestScore = score;
    }
  }
  return best;
}

const LOCALITIES: { match: string[]; name: string }[] = [
  { match: ["jayanagar", "ಜಯನಗರ"], name: "Jayanagar 4th Block" },
  { match: ["malleshwaram", "ಮಲ್ಲೇಶ್ವರ"], name: "Malleshwaram" },
  { match: ["indiranagar", "ಇಂದಿರಾನಗರ"], name: "Indiranagar" },
  { match: ["vijayanagar", "ವಿಜಯನಗರ"], name: "Vijayanagar 2nd Stage" },
  { match: ["koramangala", "ಕೋರಮಂಗಲ"], name: "Koramangala" },
  { match: ["whitefield", "ವೈಟ್‌ಫೀಲ್ಡ್"], name: "Whitefield" },
];

export function suggestLocality(text: string): string | null {
  const lower = text.toLowerCase();
  return LOCALITIES.find((l) => l.match.some((m) => lower.includes(m)))?.name ?? null;
}

/* ---------- Sample transcripts (demo only) ---------- */

export const SAMPLE_TRANSCRIPTS: Record<Lang, string[]> = {
  en: [
    "There is a big pothole on 5th Cross Road near the Jayanagar 4th Block bus stop. Two-wheelers are falling at night. Please repair it soon.",
    "Garbage has not been collected on our street for five days. It is near the Sri Rama temple in Malleshwaram and it smells very bad.",
    "The streetlight outside house number 42, 2nd Main, Indiranagar has not been working for one week. The street is completely dark at night.",
    "We have not received water supply for three days in Vijayanagar 2nd Stage. Please send a tanker or fix the pipeline.",
  ],
  kn: [
    "ಜಯನಗರ 4ನೇ ಬ್ಲಾಕ್ ಬಸ್ ನಿಲ್ದಾಣದ ಹತ್ತಿರ 5ನೇ ಕ್ರಾಸ್ ರಸ್ತೆಯಲ್ಲಿ ದೊಡ್ಡ ಗುಂಡಿ ಇದೆ. ರಾತ್ರಿ ದ್ವಿಚಕ್ರ ವಾಹನಗಳು ಬೀಳುತ್ತಿವೆ. ದಯವಿಟ್ಟು ಬೇಗ ಸರಿಪಡಿಸಿ.",
    "ಮಲ್ಲೇಶ್ವರಂನ ಶ್ರೀ ರಾಮ ದೇವಸ್ಥಾನದ ಹತ್ತಿರ ನಮ್ಮ ಬೀದಿಯಲ್ಲಿ ಐದು ದಿನಗಳಿಂದ ಕಸ ಸಂಗ್ರಹಿಸಿಲ್ಲ. ತುಂಬಾ ದುರ್ವಾಸನೆ ಬರುತ್ತಿದೆ.",
    "ಇಂದಿರಾನಗರ 2ನೇ ಮುಖ್ಯ ರಸ್ತೆಯ ಮನೆ ಸಂಖ್ಯೆ 42ರ ಹೊರಗಿನ ಬೀದಿ ದೀಪ ಒಂದು ವಾರದಿಂದ ಉರಿಯುತ್ತಿಲ್ಲ. ರಾತ್ರಿ ಬೀದಿ ಸಂಪೂರ್ಣ ಕತ್ತಲಾಗಿದೆ.",
    "ವಿಜಯನಗರ 2ನೇ ಹಂತದಲ್ಲಿ ಮೂರು ದಿನಗಳಿಂದ ನೀರು ಸರಬರಾಜು ಆಗಿಲ್ಲ. ದಯವಿಟ್ಟು ಟ್ಯಾಂಕರ್ ಕಳುಹಿಸಿ ಅಥವಾ ಪೈಪ್‌ಲೈನ್ ಸರಿಪಡಿಸಿ.",
  ],
};

/* ---------- Validation & registration ---------- */

export function missingFields(d: Draft): (keyof Draft)[] {
  const missing: (keyof Draft)[] = [];
  if (!d.category) missing.push("category");
  if (d.description.trim().length < 10) missing.push("description");
  if (!d.state) missing.push("state");
  if (!d.city) missing.push("city");
  if (!d.locality.trim()) missing.push("locality");
  return missing;
}

/** A complaint can only be registered when details are complete AND the citizen explicitly confirmed. */
export function canRegister(d: Draft | null, confirmed: boolean): boolean {
  return !!d && confirmed && missingFields(d).length === 0;
}

export function stateCode(state: string): string {
  return STATES.find((s) => s.name === state)?.code ?? "IN";
}

export function generateReference(state: string, date = new Date(), rand = Math.random): string {
  const n = Math.floor(100000 + rand() * 900000);
  return `OVI-${stateCode(state)}-${date.getFullYear()}-${n}`;
}

export function normaliseReference(ref: string): string {
  return ref.trim().toUpperCase().replace(/\s+/g, "");
}

export function registerDraft(d: Draft, now = new Date()): Complaint {
  if (!d.category) throw new Error("Category required");
  const { autoFilled: _a, ...rest } = d;
  return {
    ...rest,
    category: d.category,
    reference: generateReference(d.state, now),
    department: suggestDepartment(d.category, d.city) ?? "To be assigned",
    createdAt: now.toISOString(),
    status: "registered",
    timeline: [
      {
        status: "registered",
        at: now.toISOString(),
        note: "Demo complaint saved on this device. Not sent to any department.",
      },
    ],
    demo: true,
  };
}

/* ---------- Realistic sample complaints for tracking demo ---------- */

export const SAMPLE_COMPLAINTS: Complaint[] = [
  {
    reference: "OVI-KA-2026-104382",
    category: "pothole",
    description:
      "Large pothole on 5th Cross Road near Jayanagar 4th Block bus stop. Two-wheelers are skidding at night, especially after rain.",
    state: "Karnataka",
    city: "Bengaluru",
    locality: "Jayanagar 4th Block",
    location: "5th Cross Road, opposite the BMTC bus stop",
    language: "en",
    inputMode: "voice",
    department: "Greater Bengaluru Authority · Roads & Infrastructure",
    createdAt: "2026-11-09T09:42:00.000Z",
    status: "in_progress",
    timeline: [
      { status: "registered", at: "2026-11-09T09:42:00.000Z", note: "Complaint received via voice (English)." },
      { status: "assigned", at: "2026-11-10T06:15:00.000Z", note: "Assigned to Assistant Executive Engineer, Jayanagar sub-division." },
      { status: "in_progress", at: "2026-11-14T04:30:00.000Z", note: "Site inspected. Patchwork scheduled this week." },
    ],
    demo: true,
  },
  {
    reference: "OVI-KA-2026-238915",
    category: "garbage",
    description: "ಮಲ್ಲೇಶ್ವರಂನ ಶ್ರೀ ರಾಮ ದೇವಸ್ಥಾನದ ಹತ್ತಿರ ಐದು ದಿನಗಳಿಂದ ಕಸ ಸಂಗ್ರಹಿಸಿಲ್ಲ.",
    state: "Karnataka",
    city: "Bengaluru",
    locality: "Malleshwaram",
    location: "8th Cross, near Sri Rama Temple",
    language: "kn",
    inputMode: "voice",
    department: "Bengaluru Solid Waste Management Ltd (BSWML)",
    createdAt: "2026-11-02T13:05:00.000Z",
    status: "resolved",
    timeline: [
      { status: "registered", at: "2026-11-02T13:05:00.000Z", note: "Complaint received via voice (Kannada)." },
      { status: "assigned", at: "2026-11-02T16:20:00.000Z", note: "Assigned to ward garbage contractor, Ward 45." },
      { status: "in_progress", at: "2026-11-03T03:10:00.000Z", note: "Collection vehicle dispatched." },
      { status: "resolved", at: "2026-11-03T07:45:00.000Z", note: "Garbage cleared. Daily pickup resumed." },
    ],
    demo: true,
  },
  {
    reference: "OVI-KA-2026-317604",
    category: "streetlight",
    description: "Streetlight outside house no. 42 has not been working for a week. The street is completely dark at night.",
    state: "Karnataka",
    city: "Mysuru",
    locality: "Saraswathipuram",
    location: "2nd Main, outside house no. 42",
    language: "en",
    inputMode: "text",
    department: "Mysuru City Corporation · Electrical (Streetlights)",
    createdAt: "2026-11-16T15:30:00.000Z",
    status: "assigned",
    timeline: [
      { status: "registered", at: "2026-11-16T15:30:00.000Z", note: "Complaint received via text (English)." },
      { status: "assigned", at: "2026-11-17T05:00:00.000Z", note: "Forwarded to the zonal electrical maintenance team." },
    ],
    demo: true,
  },
];

export function findComplaint(ref: string, extra: Complaint[] = []): Complaint | null {
  const key = normaliseReference(ref);
  if (!key) return null;
  return [...extra, ...SAMPLE_COMPLAINTS].find((c) => c.reference === key) ?? null;
}

export const categoryLabelKey = (id: CategoryId): TKey => `cat.${id}` as TKey;
export const categoryDescKey = (id: CategoryId): TKey => `cat.${id}.d` as TKey;
export const statusLabelKey = (id: StatusId): TKey => `status.${id}` as TKey;
