import { STATUSES, STATUS_ORDER } from "../bombus/index.js";

export function totalLine(n) {
  return `${n} ${n === 1 ? "colmeia" : "colmeias"} ao todo`;
}

export function legendCounts(hives) {
  const counts = {};
  for (const hive of hives) counts[hive.status] = (counts[hive.status] || 0) + 1;
  return STATUS_ORDER.filter((key) => counts[key]).map((key) => ({
    key,
    label: STATUSES[key].label,
    count: counts[key],
  }));
}

const ISO = /^(\d{4})-(\d{2})-(\d{2})/;

export function formatDate(iso) {
  const m = ISO.exec(typeof iso === "string" ? iso : "");
  return m ? `${m[3]}/${m[2]}/${m[1]}` : "—";
}

function dayNumber(value) {
  if (typeof value === "string") {
    const m = ISO.exec(value);
    if (m) return Date.UTC(+m[1], +m[2] - 1, +m[3]) / 86400000;
  }
  const d = value instanceof Date ? value : new Date();
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
}

export function relativeDays(iso, today) {
  if (typeof iso !== "string" || !ISO.test(iso)) return "";
  const n = Math.round(dayNumber(today) - dayNumber(iso));
  if (n <= 0) return "hoje";
  if (n === 1) return "ontem";
  return `há ${n} dias`;
}

export function sheetSummary(hive, today) {
  const rel = relativeDays(hive.lastInspection, today);
  const parts = [];
  if (hive.species) parts.push(hive.species);
  if (rel) parts.push(`revisada ${rel}`);
  return parts.join(" · ");
}
