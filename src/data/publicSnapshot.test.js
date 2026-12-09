import { describe, expect, it } from "vitest";
import { parsePublicSnapshot } from "./publicSnapshot.js";

const raw = {
  meliponarioId: 10,
  farmName: "Meliponário Isobe",
  updatedAt: "2026-12-05T14:30:00Z",
  address: "should not survive",
  hives: [
    {
      code: "12",
      status: "stable",
      species: "  Jataí ",
      scientificName: " Tetragonisca angustula ",
      addedAt: "2024-08-14",
      lastInspection: "2026-10-05",
      notes: "Forte.",
      lat: -25.7,
      lng: -49.1,
      address: "Rua X",
    },
    { code: "13", status: "Estável", addedAt: "14/08/2024", lastInspection: "ontem" },
  ],
};

describe("parsePublicSnapshot", () => {
  it("keeps only the listed fields and trims species", () => {
    const out = parsePublicSnapshot(raw);
    expect(out).toEqual({
      farmName: "Meliponário Isobe",
      updatedAt: "2026-12-05T14:30:00Z",
      hives: [
        {
          code: "12",
          status: "stable",
          species: "Jataí",
          scientificName: "Tetragonisca angustula",
          addedAt: "2024-08-14",
          lastInspection: "2026-10-05",
          notes: "Forte.",
        },
        { code: "13", status: "stable" },
      ],
    });
    expect(JSON.stringify(out)).not.toMatch(/lat|lng|address/);
  });

  it("drops bad dates", () => {
    const hive = parsePublicSnapshot(raw).hives[1];
    expect(hive.addedAt).toBeUndefined();
    expect(hive.lastInspection).toBeUndefined();
  });

  it("throws on a missing farmName or hives", () => {
    expect(() => parsePublicSnapshot({ hives: [] })).toThrow();
    expect(() => parsePublicSnapshot({ farmName: "A" })).toThrow();
    expect(() => parsePublicSnapshot(null)).toThrow();
  });

  it("is idempotent", () => {
    const once = parsePublicSnapshot(raw);
    expect(parsePublicSnapshot(once)).toEqual(once);
  });
});
