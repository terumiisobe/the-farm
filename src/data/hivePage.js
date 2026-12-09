/** Finds a hive by code among map hives and coded off-map hives. */
export function findHive(snapshot, code) {
  if (!snapshot) return null;
  const want = String(code ?? "").trim();
  if (want === "") return null;
  for (const list of [snapshot.hives, snapshot.offMap]) {
    if (!Array.isArray(list)) continue;
    const hit = list.find((hive) => hive && hive.code != null && String(hive.code).trim() === want);
    if (hit) return hit;
  }
  return null;
}

const pad = (n) => String(n).padStart(2, "0");

export function offlineNote(savedAt) {
  const d = new Date(savedAt);
  return `Sem conexão · dados de ${pad(d.getDate())}/${pad(d.getMonth() + 1)} às ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
