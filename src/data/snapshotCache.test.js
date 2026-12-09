import { describe, expect, it } from "vitest";
import {
  cacheKey,
  clearSnapshot,
  MAX_AGE_MS,
  planRequest,
  readSnapshot,
  resolveFailure,
  resolveSkipped,
  saveSnapshot,
} from "./snapshotCache.js";

function memory() {
  const map = new Map();
  return {
    map,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

const snap = (name) => ({ farmName: name, updatedAt: null, hives: [{ code: "1", status: "stable" }] });
const NOW = Date.UTC(2026, 11, 9, 12);

describe("snapshotCache storage", () => {
  it("round-trips per id without collisions", () => {
    const s = memory();
    saveSnapshot(s, "10", snap("A"), NOW);
    saveSnapshot(s, "11", snap("B"), NOW);
    expect(readSnapshot(s, "10", NOW).snapshot.farmName).toBe("A");
    expect(readSnapshot(s, "11", NOW).snapshot.farmName).toBe("B");
    expect(readSnapshot(s, "10", NOW).savedAt).toBe(NOW);
    expect(readSnapshot(s, "12", NOW)).toBeNull();
    expect(cacheKey("10")).toBe("bombus:v1:public-meliponario:10");
  });

  it("stores no token", () => {
    const s = memory();
    saveSnapshot(s, "10", { ...snap("A"), token: "secret-abc" }, NOW);
    expect(s.map.get(cacheKey("10"))).not.toContain("secret-abc");
  });

  it("removes corrupt, wrong-version and invalid entries", () => {
    const s = memory();
    const key = cacheKey("10");
    for (const bad of [
      "{nope",
      JSON.stringify({ v: 2, savedAt: NOW, json: snap("A") }),
      JSON.stringify({ v: 1, savedAt: NOW, json: { hives: [] } }),
    ]) {
      s.setItem(key, bad);
      expect(readSnapshot(s, "10", NOW)).toBeNull();
      expect(s.map.has(key)).toBe(false);
    }
  });

  it("keeps 30 days exactly and removes 30 days + 1 ms", () => {
    const s = memory();
    saveSnapshot(s, "10", snap("A"), NOW);
    expect(readSnapshot(s, "10", NOW + MAX_AGE_MS)).not.toBeNull();
    expect(readSnapshot(s, "10", NOW + MAX_AGE_MS + 1)).toBeNull();
    expect(s.map.has(cacheKey("10"))).toBe(false);
  });

  it("clearSnapshot removes the entry", () => {
    const s = memory();
    saveSnapshot(s, "10", snap("A"), NOW);
    clearSnapshot(s, "10");
    expect(readSnapshot(s, "10", NOW)).toBeNull();
  });
});

describe("request decisions", () => {
  it("skips the fetch offline or without a token", () => {
    expect(planRequest({ online: false, token: "t" })).toEqual({ fetch: false, reason: "offline" });
    expect(planRequest({ online: true, token: null })).toEqual({ fetch: false, reason: "no-token" });
    expect(planRequest({ online: true, token: "t" }).fetch).toBe(true);
  });

  it("resolves skipped requests", () => {
    expect(resolveSkipped({ reason: "offline", hasCache: true }).screen).toBe("cache");
    expect(resolveSkipped({ reason: "offline", hasCache: false }).screen).toBe("offline");
    expect(resolveSkipped({ reason: "no-token", hasCache: true }).screen).toBe("cache");
    expect(resolveSkipped({ reason: "no-token", hasCache: false }).screen).toBe("error");
  });

  it("resolves network and 5xx failures", () => {
    expect(resolveFailure({ failure: "network", hasCache: true })).toEqual({ screen: "cache", clear: false });
    expect(resolveFailure({ failure: "network", hasCache: false }).screen).toBe("offline");
    expect(resolveFailure({ failure: 500, hasCache: true }).screen).toBe("cache");
    expect(resolveFailure({ failure: 500, hasCache: false }).screen).toBe("error");
  });

  it("clears the cache and errors on 401/403/404 even with a cache", () => {
    for (const failure of [401, 403, 404]) {
      expect(resolveFailure({ failure, hasCache: true })).toEqual({ screen: "error", clear: true });
      expect(resolveFailure({ failure, hasCache: false })).toEqual({ screen: "error", clear: true });
    }
  });
});
