import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { isLang, translate, type Lang, type TKey } from "./i18n";
import { emptyDraft, type Complaint, type Draft } from "./complaint";

const KEYS = { lang: "onevoice.lang", draft: "onevoice.draft", complaints: "onevoice.complaints" };

interface AppState {
  hydrated: boolean;
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (k: TKey, vars?: Record<string, string>) => string;
  draft: Draft | null;
  updateDraft: (patch: Partial<Draft>) => void;
  clearDraft: () => void;
  complaints: Complaint[];
  addComplaint: (c: Complaint) => void;
}

const Ctx = createContext<AppState | null>(null);

function read<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}
function write(key: string, value: unknown) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable */
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [lang, setLangState] = useState<Lang>("en");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [complaints, setComplaints] = useState<Complaint[]>([]);

  useEffect(() => {
    const l = read<Lang>(KEYS.lang);
    if (isLang(l)) setLangState(l);
    const saved = read<Partial<Draft>>(KEYS.draft);
    // Older saved drafts may lack newer fields; fill them with defaults.
    setDraft(saved ? { ...emptyDraft(isLang(saved.language) ? saved.language : "en"), ...saved } : null);
    setComplaints(read<Complaint[]>(KEYS.complaints) ?? []);
    setHydrated(true);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    write(KEYS.lang, l);
  }, []);

  const updateDraft = useCallback(
    (patch: Partial<Draft>) => {
      setDraft((prev) => {
        const next = { ...(prev ?? emptyDraft(lang)), ...patch };
        write(KEYS.draft, next);
        return next;
      });
    },
    [lang],
  );

  const clearDraft = useCallback(() => {
    setDraft(null);
    write(KEYS.draft, null);
  }, []);

  const addComplaint = useCallback((c: Complaint) => {
    setComplaints((prev) => {
      const next = [c, ...prev].slice(0, 20);
      write(KEYS.complaints, next);
      return next;
    });
  }, []);

  const value = useMemo<AppState>(
    () => ({
      hydrated,
      lang,
      setLang,
      t: (k, vars) => translate(lang, k, vars),
      draft,
      updateDraft,
      clearDraft,
      complaints,
      addComplaint,
    }),
    [hydrated, lang, setLang, draft, updateDraft, clearDraft, complaints, addComplaint],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
