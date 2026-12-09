import { describe, expect, it } from "vitest";
import { findHive, offlineNote } from "./hivePage.js";

describe("findHive", () => {
  const snapshot = {
    hives: [{ code: "12", status: "stable" }],
    offMap: [{ code: "7", status: "lost" }, { code: null, status: "stable" }],
  };

  it("finds map and coded off-map hives", () => {
    expect(findHive(snapshot, "12").code).toBe("12");
    expect(findHive(snapshot, "7").status).toBe("lost");
  });

  it("returns null otherwise", () => {
    expect(findHive(snapshot, "99")).toBeNull();
    expect(findHive(snapshot, "")).toBeNull();
    expect(findHive(null, "12")).toBeNull();
    expect(findHive({ hives: [{ code: "1" }] }, "1").code).toBe("1");
  });
});

describe("offlineNote", () => {
  it("formats local time zero-padded", () => {
    const saved = new Date(2026, 11, 5, 14, 30).getTime();
    expect(offlineNote(saved)).toBe("Sem conexão · dados de 05/12 às 14:30");
    expect(offlineNote(new Date(2026, 0, 2, 3, 4).getTime())).toBe("Sem conexão · dados de 02/01 às 03:04");
  });
});
