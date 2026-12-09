import { describe, expect, it } from "vitest";
import { formatDate, legendCounts, relativeDays, sheetSummary, totalLine } from "./hiveSummary.js";

describe("totalLine", () => {
  it("handles zero, one and many", () => {
    expect(totalLine(0)).toBe("0 colmeias ao todo");
    expect(totalLine(1)).toBe("1 colmeia ao todo");
    expect(totalLine(21)).toBe("21 colmeias ao todo");
  });
});

describe("legendCounts", () => {
  it("lists present statuses in Bombus order and omits zeros", () => {
    const hives = [
      { status: "sold" }, { status: "stable" }, { status: "stable" },
      { status: "recovering" }, { status: "developing" },
    ];
    expect(legendCounts(hives)).toEqual([
      { key: "stable", label: "Estável", count: 2 },
      { key: "developing", label: "Desenvolvendo", count: 1 },
      { key: "recovering", label: "Recuperando", count: 1 },
      { key: "sold", label: "Vendida", count: 1 },
    ]);
  });
  it("is empty for an empty yard", () => {
    expect(legendCounts([])).toEqual([]);
  });
});

describe("formatDate", () => {
  it("formats ISO as DD/MM/AAAA", () => {
    expect(formatDate("2024-08-14")).toBe("14/08/2024");
  });
  it("returns an em dash when missing or invalid", () => {
    expect(formatDate(undefined)).toBe("—");
    expect(formatDate("")).toBe("—");
    expect(formatDate("nope")).toBe("—");
  });
});

describe("relativeDays", () => {
  it("says hoje, ontem and há N dias against a fixed today", () => {
    expect(relativeDays("2024-09-10", "2024-09-10")).toBe("hoje");
    expect(relativeDays("2024-09-09", "2024-09-10")).toBe("ontem");
    expect(relativeDays("2024-09-01", "2024-09-10")).toBe("há 9 dias");
  });
  it("is empty without a date", () => {
    expect(relativeDays(undefined, "2024-09-10")).toBe("");
  });
});

describe("sheetSummary", () => {
  const today = "2024-09-10";
  it("joins species and relative revision", () => {
    expect(sheetSummary({ species: "Mandaçaia", lastInspection: "2024-09-01" }, today))
      .toBe("Mandaçaia · revisada há 9 dias");
  });
  it("omits species when missing", () => {
    expect(sheetSummary({ lastInspection: "2024-09-01" }, today)).toBe("revisada há 9 dias");
    expect(sheetSummary({ lastInspection: "2024-09-10" }, today)).toBe("revisada hoje");
    expect(sheetSummary({ lastInspection: "2024-09-09" }, today)).toBe("revisada ontem");
  });
  it("shows nothing revision-related without lastInspection", () => {
    expect(sheetSummary({}, today)).toBe("");
    expect(sheetSummary({ species: "Mandaçaia" }, today)).toBe("Mandaçaia");
  });
});
