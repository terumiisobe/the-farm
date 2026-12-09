import { parsePublicSnapshot } from "./publicSnapshot.js";

export const CACHE_VERSION = 1;
export const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

export function cacheKey(meliponarioId) {
  return `bombus:v1:public-meliponario:${meliponarioId}`;
}

/** Stores the parsed snapshot. The token is never part of the entry. */
export function saveSnapshot(storage, meliponarioId, snapshot, now) {
  const entry = { v: CACHE_VERSION, savedAt: now, json: parsePublicSnapshot(snapshot) };
  try {
    storage.setItem(cacheKey(meliponarioId), JSON.stringify(entry));
    return true;
  } catch {
    return false;
  }
}

export function clearSnapshot(storage, meliponarioId) {
  try {
    storage.removeItem(cacheKey(meliponarioId));
  } catch {
    /* storage unavailable */
  }
}

/**
 * Invalid or expired entries are removed and read as absent.
 * @returns {{ snapshot: import("./publicSnapshot.js").PublicSnapshot, savedAt: number } | null}
 */
export function readSnapshot(storage, meliponarioId, now) {
  let raw;
  try {
    raw = storage.getItem(cacheKey(meliponarioId));
  } catch {
    return null;
  }
  if (raw == null) return null;
  try {
    const entry = JSON.parse(raw);
    if (!entry || entry.v !== CACHE_VERSION || typeof entry.savedAt !== "number") {
      throw new Error("bad entry");
    }
    if (now - entry.savedAt > MAX_AGE_MS) throw new Error("expired");
    return { snapshot: parsePublicSnapshot(entry.json), savedAt: entry.savedAt };
  } catch {
    clearSnapshot(storage, meliponarioId);
    return null;
  }
}

/** Whether to hit the network at all. */
export function planRequest({ online, token }) {
  if (online === false) return { fetch: false, reason: "offline" };
  if (!token) return { fetch: false, reason: "no-token" };
  return { fetch: true, reason: "ok" };
}

/**
 * What to show when a request did not deliver fresh data.
 * `failure` is "network" or an HTTP status number.
 * @returns {{ screen: "cache" | "offline" | "error", clear: boolean }}
 */
export function resolveFailure({ failure, hasCache }) {
  if (failure === 401 || failure === 403 || failure === 404) {
    return { screen: "error", clear: true };
  }
  if (hasCache) return { screen: "cache", clear: false };
  return { screen: failure === "network" ? "offline" : "error", clear: false };
}

/** What to show when no request is made. */
export function resolveSkipped({ reason, hasCache }) {
  if (hasCache) return { screen: "cache", clear: false };
  return { screen: reason === "offline" ? "offline" : "error", clear: false };
}
