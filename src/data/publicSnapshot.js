import { toStatusKey } from "./statusMap.js";

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * @typedef {{
 *   code: string, status: string, species?: string, scientificName?: string,
 *   addedAt?: string, lastInspection?: string, notes?: string,
 * }} PublicHive
 * @typedef {{ farmName: string, updatedAt: string | null, hives: PublicHive[] }} PublicSnapshot
 */

/**
 * Keeps only the fields of GET /v1/public/meliponarios/{id}. Throws on a bad shape.
 * @param {unknown} json
 * @returns {PublicSnapshot}
 */
export function parsePublicSnapshot(json) {
  if (json == null || typeof json !== "object" || Array.isArray(json)) {
    throw new Error("public snapshot must be an object");
  }
  const body = /** @type {Record<string, unknown>} */ (json);
  const farmName = typeof body.farmName === "string" ? body.farmName.trim() : "";
  if (farmName === "") throw new Error("farmName must be a non-empty string");
  if (!Array.isArray(body.hives)) throw new Error("hives must be an array");
  const hives = [];
  for (const raw of body.hives) {
    const hive = parseHive(raw);
    if (hive) hives.push(hive);
  }
  return {
    farmName,
    updatedAt: typeof body.updatedAt === "string" ? body.updatedAt : null,
    hives,
  };
}

function parseHive(raw) {
  if (raw == null || typeof raw !== "object" || Array.isArray(raw)) return null;
  const record = /** @type {Record<string, unknown>} */ (raw);
  const code = typeof record.code === "number" ? String(record.code) : text(record.code);
  if (!code) return null;
  const hive = { code, status: toStatusKey(record.status) };
  const species = text(record.species);
  if (species) hive.species = species;
  const scientificName = text(record.scientificName);
  if (scientificName) hive.scientificName = scientificName;
  const addedAt = date(record.addedAt);
  if (addedAt) hive.addedAt = addedAt;
  const lastInspection = date(record.lastInspection);
  if (lastInspection) hive.lastInspection = lastInspection;
  if (typeof record.notes === "string") hive.notes = record.notes;
  return hive;
}

function text(value) {
  return typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;
}

function date(value) {
  return typeof value === "string" && DATE.test(value) ? value : undefined;
}
