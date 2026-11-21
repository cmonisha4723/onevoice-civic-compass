import type { Lang, LocalizedText, TKey } from "./i18n";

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
  note: LocalizedText | string;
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
  pothole: ["pothole", "road", "crater", "pit", "ಗುಂಡಿ", "ರಸ್ತೆ", "गड्ढ", "सड़क"],
  garbage: ["garbage", "waste", "trash", "dustbin", "bin", "ಕಸ", "ತ್ಯಾಜ್ಯ", "ತೊಟ್ಟಿ", "कचरा", "कूड़ा", "कूड़े"],
  water: ["water", "tanker", "pipeline", "tap", "leak", "ನೀರು", "ಟ್ಯಾಂಕರ್", "ಪೈಪ್", "पानी", "टैंकर", "पाइप", "नल"],
  streetlight: [
    "streetlight",
    "street light",
    "lamp",
    "dark",
    "light",
    "ಬೀದಿ ದೀಪ",
    "ದೀಪ",
    "ಕತ್ತಲ",
    "स्ट्रीट लाइट",
    "लाइट",
    "बत्ती",
    "अंधेरा",
  ],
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
  { match: ["jayanagar", "ಜಯನಗರ", "जयनगर"], name: "Jayanagar 4th Block" },
  { match: ["malleshwaram", "ಮಲ್ಲೇಶ್ವರ", "मल्लेश्वरम"], name: "Malleshwaram" },
  { match: ["indiranagar", "ಇಂದಿರಾನಗರ", "इंदिरानगर"], name: "Indiranagar" },
  { match: ["vijayanagar", "ವಿಜಯನಗರ", "विजयनगर"], name: "Vijayanagar 2nd Stage" },
  { match: ["koramangala", "ಕೋರಮಂಗಲ", "कोरमंगला"], name: "Koramangala" },
  { match: ["whitefield", "ವೈಟ್‌ಫೀಲ್ಡ್", "व्हाइटफ़ील्ड", "व्हाइटफील्ड"], name: "Whitefield" },
];

export function suggestLocality(text: string): string | null {
  const lower = text.toLowerCase();
  return LOCALITIES.find((l) => l.match.some((m) => lower.includes(m)))?.name ?? null;
}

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
        note: { en: "Demo complaint saved on this device. Not sent to any department.", kn: "ಪ್ರಾತ್ಯಕ್ಷಿಕೆ ದೂರನ್ನು ಈ ಸಾಧನದಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ. ಯಾವುದೇ ಇಲಾಖೆಗೆ ಕಳುಹಿಸಿಲ್ಲ.", hi: "डेमो शिकायत इसी डिवाइस पर सेव हुई है. किसी विभाग को नहीं भेजी गई." },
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
      { status: "registered", at: "2026-11-09T09:42:00.000Z", note: { en: "Complaint received via voice (English).", kn: "ಧ್ವನಿಯ ಮೂಲಕ ದೂರು ಸ್ವೀಕರಿಸಲಾಗಿದೆ (ಇಂಗ್ಲಿಷ್).", hi: "शिकायत आवाज़ से मिली (अंग्रेज़ी)." } },
      { status: "assigned", at: "2026-11-10T06:15:00.000Z", note: { en: "Assigned to Assistant Executive Engineer, Jayanagar sub-division.", kn: "ಜಯನಗರ ಉಪವಿಭಾಗದ ಸಹಾಯಕ ಕಾರ್ಯಪಾಲಕ ಇಂಜಿನಿಯರ್ ಅವರಿಗೆ ನಿಯೋಜಿಸಲಾಗಿದೆ.", hi: "जयनगर उप-मंडल के सहायक कार्यकारी अभियंता को सौंपी गई." } },
      { status: "in_progress", at: "2026-11-14T04:30:00.000Z", note: { en: "Site inspected. Patchwork scheduled this week.", kn: "ಸ್ಥಳ ಪರಿಶೀಲನೆ ಆಗಿದೆ. ಈ ವಾರ ಗುಂಡಿ ಮುಚ್ಚುವ ಕೆಲಸ ನಿಗದಿಯಾಗಿದೆ.", hi: "जगह का निरीक्षण हो गया. इस हफ़्ते गड्ढा भरने का काम तय है." } },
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
      { status: "registered", at: "2026-11-02T13:05:00.000Z", note: { en: "Complaint received via voice (Kannada).", kn: "ಧ್ವನಿಯ ಮೂಲಕ ದೂರು ಸ್ವೀಕರಿಸಲಾಗಿದೆ (ಕನ್ನಡ).", hi: "शिकायत आवाज़ से मिली (कन्नड़)." } },
      { status: "assigned", at: "2026-11-02T16:20:00.000Z", note: { en: "Assigned to ward garbage contractor, Ward 45.", kn: "ವಾರ್ಡ್ 45ರ ಕಸ ಗುತ್ತಿಗೆದಾರರಿಗೆ ನಿಯೋಜಿಸಲಾಗಿದೆ.", hi: "वार्ड 45 के कचरा ठेकेदार को सौंपी गई." } },
      { status: "in_progress", at: "2026-11-03T03:10:00.000Z", note: { en: "Collection vehicle dispatched.", kn: "ಕಸ ಸಂಗ್ರಹಣಾ ವಾಹನ ಕಳುಹಿಸಲಾಗಿದೆ.", hi: "कचरा उठाने वाली गाड़ी भेजी गई." } },
      { status: "resolved", at: "2026-11-03T07:45:00.000Z", note: { en: "Garbage cleared. Daily pickup resumed.", kn: "ಕಸ ತೆರವುಗೊಳಿಸಲಾಗಿದೆ. ದಿನನಿತ್ಯದ ಸಂಗ್ರಹಣೆ ಮತ್ತೆ ಆರಂಭವಾಗಿದೆ.", hi: "कचरा हटा दिया गया. रोज़ कचरा उठना फिर शुरू हुआ." } },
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
      { status: "registered", at: "2026-11-16T15:30:00.000Z", note: { en: "Complaint received via text (English).", kn: "ಟೈಪ್ ಮಾಡಿದ ದೂರು ಸ್ವೀಕರಿಸಲಾಗಿದೆ (ಇಂಗ್ಲಿಷ್).", hi: "टाइप की गई शिकायत मिली (अंग्रेज़ी)." } },
      { status: "assigned", at: "2026-11-17T05:00:00.000Z", note: { en: "Forwarded to the zonal electrical maintenance team.", kn: "ವಲಯ ವಿದ್ಯುತ್ ನಿರ್ವಹಣಾ ತಂಡಕ್ಕೆ ಕಳುಹಿಸಲಾಗಿದೆ.", hi: "ज़ोनल बिजली रखरखाव टीम को भेजी गई." } },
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
