import { describe, expect, it } from "vitest";
import { dictionaries, isLang, localeFor, translate, type Lang, type TKey } from "@/lib/i18n";
import { classifyRecognitionError, pickVoice } from "@/lib/speech";
import { suggestCategory, suggestLocality } from "@/lib/complaint";

describe("speech locales follow the selected language", () => {
  it.each([
    ["kn", "kn-IN"],
    ["en", "en-IN"],
    ["hi", "hi-IN"],
  ] as const)("%s -> %s", (lang, locale) => {
    expect(localeFor(lang)).toBe(locale);
  });
});

describe("three languages are supported", () => {
  it("accepts en, kn and hi as saved preferences", () => {
    expect(["en", "kn", "hi"].every(isLang)).toBe(true);
    expect(isLang("ta")).toBe(false);
  });

  const visibleKeys: TKey[] = [
    "nav.home",
    "nav.track",
    "cat.pothole",
    "cat.streetlight",
    "details.locality",
    "confirm.register",
    "track.search",
  ];
  it.each(["kn", "hi"] as Lang[])("%s translates navigation, categories, form labels and confirmation", (lang) => {
    for (const k of visibleKeys) expect(translate(lang, k)).not.toBe(translate("en", k));
  });

  it("every dictionary has every key filled in", () => {
    const keys = Object.keys(dictionaries.en) as TKey[];
    for (const lang of ["kn", "hi"] as Lang[]) {
      for (const k of keys) expect(dictionaries[lang][k]?.trim(), `${lang}:${k}`).toBeTruthy();
    }
  });

  it("fills in values in translated messages", () => {
    expect(translate("hi", "track.spoken", { ref: "X1", status: "हल हो गई" })).toBe(
      "शिकायत नंबर X1. अभी की स्थिति: हल हो गई.",
    );
  });
});

describe("speech recognition errors", () => {
  it("treats a blocked microphone as permission denied", () => {
    expect(classifyRecognitionError("not-allowed")).toBe("denied");
  });
  it("stays silent when we abort on purpose", () => {
    expect(classifyRecognitionError("aborted")).toBeNull();
  });
});

describe("voice selection for read-aloud", () => {
  const voices = [{ lang: "en-US" }, { lang: "hi-IN" }, { lang: "kn_IN" }];
  it("picks the matching Indian locale", () => {
    expect(pickVoice(voices, "hi")?.lang).toBe("hi-IN");
    expect(pickVoice(voices, "kn")?.lang).toBe("kn_IN");
  });
  it("falls back to another voice of the same language", () => {
    expect(pickVoice(voices, "en")?.lang).toBe("en-US");
  });
  it("returns nothing when no voice exists for the language", () => {
    expect(pickVoice([{ lang: "en-US" }], "kn")).toBeNull();
  });
});

describe("Hindi complaints are understood", () => {
  it.each([
    ["जयनगर में सड़क पर बड़ा गड्ढा है", "pothole"],
    ["पाँच दिन से कचरा नहीं उठा", "garbage"],
    ["तीन दिन से पानी नहीं आया", "water"],
    ["स्ट्रीट लाइट बंद है, रात को अंधेरा रहता है", "streetlight"],
  ])("%s -> %s", (text, expected) => {
    expect(suggestCategory(text)).toBe(expected);
  });
  it("recognises a Hindi locality name", () => {
    expect(suggestLocality("इंदिरानगर में लाइट खराब है")).toBe("Indiranagar");
  });
});
