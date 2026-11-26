import { describe, expect, it } from "vitest";
import { finalizeUnderstanding, normaliseCity, type ComplaintFields, type RawUnderstanding } from "@/lib/understanding";

const empty: ComplaintFields = { category: null, description: null, state: null, city: null, locality: null, location: null, duration: null };
const raw = (o: Partial<RawUnderstanding>): RawUnderstanding => ({
  ...empty, is_civic_complaint: true, needs_clarification: false, department: null, missing: [], follow_up_question: null, ...o,
});

describe("AI output post-processing", () => {
  it("maps city aliases and sets the state from the city", () => {
    expect(normaliseCity("Bangalore")).toEqual({ city: "Bengaluru", state: "Karnataka" });
  });
  it("flags cities outside the pilot instead of accepting them", () => {
    const r = finalizeUnderstanding(raw({ category: "water", description: "No water for days", city: "Gurgaon", locality: "Sector 5" }), empty);
    expect(r.city ?? r.fields.city).toBeNull();
    expect(r.unsupportedCity).toBe("Gurgaon");
    expect(r.complete).toBe(false);
  });
  it("is complete only when category, description, city and locality are known", () => {
    const r = finalizeUnderstanding(raw({ category: "pothole", description: "Big pothole near bus stop", city: "Bengaluru", locality: "Jayanagar" }), empty);
    expect(r.complete).toBe(true);
    expect(r.department).toContain("Greater Bengaluru Authority");
  });
  it("keeps details from earlier turns when the AI omits them", () => {
    const prev = { ...empty, locality: "Malleshwaram" };
    expect(finalizeUnderstanding(raw({ category: "garbage" }), prev).fields.locality).toBe("Malleshwaram");
  });
  it("never assigns a category to unrelated requests", () => {
    const r = finalizeUnderstanding(raw({ is_civic_complaint: false, category: "pothole" }), empty);
    expect(r.complete).toBe(false);
    expect(r.needsClarification).toBe(true);
  });
});
