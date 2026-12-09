const HIVE_PATH = /^\/hives\/([^/]+)\/([^/]+)\/?$/;

/**
 * @param {string} pathname
 * @param {string} [hash]
 * @returns {{ kind: "dashboard" } | { kind: "invalid-hive" }
 *   | { kind: "hive", meliponarioId: string, code: string, token: string | null }}
 */
export function parseRoute(pathname, hash = "") {
  const path = typeof pathname === "string" ? pathname : "/";
  if (path !== "/hives" && !path.startsWith("/hives/")) return { kind: "dashboard" };
  const match = HIVE_PATH.exec(path);
  if (!match || !/^\d+$/.test(match[1])) return { kind: "invalid-hive" };
  let code;
  try {
    code = decodeURIComponent(match[2]).trim();
  } catch {
    return { kind: "invalid-hive" };
  }
  if (code === "") return { kind: "invalid-hive" };
  return { kind: "hive", meliponarioId: match[1], code, token: readToken(hash) };
}

function readToken(hash) {
  const raw = typeof hash === "string" ? hash.replace(/^#/, "") : "";
  const match = /(?:^|&)t=([^&]*)/.exec(raw);
  if (!match) return null;
  let token;
  try {
    token = decodeURIComponent(match[1]);
  } catch {
    token = match[1];
  }
  token = token.trim();
  return token !== "" ? token : null;
}
