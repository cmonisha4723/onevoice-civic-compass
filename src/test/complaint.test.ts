import { describe, expect, it } from "vitest";
import {
  canRegister,
  emptyDraft,
  findComplaint,
  generateReference,
  suggestCategory,
  suggestDepartment,
  type Draft,
} from "@/lib/complaint";

const complete: Draft = {
  ...emptyDraft("en"),
  category: "pothole",
  description: "Big pothole near the bus stop",
  locality: "Jayanagar 4th Block",
};

describe("registration requires explicit confirmation", () => {
  it("refuses a complete complaint that is not confirmed", () => {
    expect(canRegister(complete, false)).toBe(false);
  });
  it("allows a complete complaint once confirmed", () => {
    expect(canRegister(complete, true)).toBe(true);
  });
  it("refuses a confirmed complaint missing its category", () => {
    expect(canRegister({ ...complete, category: null }, true)).toBe(false);
  });
});

describe("category suggestion covers the four pilot categories", () => {
  it.each([
    ["There is a big pothole on 5th Cross Road", "pothole"],
    ["Garbage has not been collected for five days", "garbage"],
    ["No water supply for three days, send a tanker", "water"],
    ["The streetlight is not working, street is dark", "streetlight"],
    ["ಐದು ದಿನಗಳಿಂದ ಕಸ ಸಂಗ್ರಹಿಸಿಲ್ಲ", "garbage"],
    ["ಬೀದಿ ದೀಪ ಉರಿಯುತ್ತಿಲ್ಲ, ರಸ್ತೆ ಕತ್ತಲಾಗಿದೆ", "streetlight"],
  ])("%s -> %s", (text, expected) => {
    expect(suggestCategory(text)).toBe(expected);
  });
});

describe("department suggestion", () => {
  it("routes Bengaluru water complaints to BWSSB", () => {
    expect(suggestDepartment("water", "Bengaluru")).toContain("BWSSB");
  });
  it("needs a category", () => {
    expect(suggestDepartment(null, "Bengaluru")).toBeNull();
  });
});

describe("reference numbers", () => {
  it("uses the OVI-<state>-<year>-<6 digits> format", () => {
    expect(generateReference("Karnataka", new Date("2026-11-20"), () => 0.5)).toBe("OVI-KA-2026-550000");
  });
  it("finds sample complaints regardless of case and spaces", () => {
    expect(findComplaint(" ovi-ka-2026-104382 ")?.category).toBe("pothole");
  });
});
