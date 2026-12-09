import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import rawCss from "./app.css?raw";
import HivePage from "./HivePage.jsx";
import { WHATSAPP_URL } from "./contact.js";
import { cacheKey, saveSnapshot } from "./data/snapshotCache.js";

const NOW = new Date(2026, 11, 8, 10, 0).getTime();
const SAVED = new Date(2026, 11, 5, 14, 30).getTime();
const DAY = 24 * 60 * 60 * 1000;
const API = "https://api.test";

const SNAPSHOT = {
  meliponarioId: 10,
  farmName: "Meliponário Isobe",
  updatedAt: "2026-12-05T14:30:00Z",
  hives: [
    {
      code: "3",
      status: "recovering",
      species: "Jataí",
      scientificName: "Tetragonisca angustula",
      addedAt: "2025-02-20",
      lastInspection: "2026-09-28",
      notes: "Poucos potes de pólen.",
    },
    { code: "7", status: "stable", addedAt: "2024-08-14", lastInspection: "2026-10-05" },
  ],
};

function memory() {
  const map = new Map();
  return {
    map,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

const ok = (body = SNAPSHOT) => ({ ok: true, status: 200, json: async () => body });
const status = (code) => ({ ok: false, status: code, json: async () => ({}) });
const reject = async () => {
  throw new TypeError("Failed to fetch");
};

function page({ path = "/hives/10/3", hash = "#t=abc", storage = memory(), fetch, ...rest } = {}) {
  const view = render(
    <HivePage
      location={{ pathname: path, hash }}
      storage={storage}
      fetch={fetch}
      now={() => NOW}
      today="2026-12-08"
      apiBase={API}
      {...rest}
    />,
  );
  return { ...view, storage };
}

function seeded(savedAt = SAVED) {
  const storage = memory();
  saveSnapshot(storage, "10", SNAPSHOT, savedAt);
  return storage;
}

function setOnline(value) {
  Object.defineProperty(globalThis.navigator, "onLine", { value, configurable: true });
}

beforeEach(() => {
  setOnline(true);
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("HivePage ready", () => {
  it("requests the public endpoint with a bearer token and no X-User-Id", async () => {
    const fetch = vi.fn(async () => ok());
    page({ fetch });
    await screen.findByRole("region", { name: "Detalhes da colmeia 3" });
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe(`${API}/v1/public/meliponarios/10`);
    expect(init.headers.Authorization).toBe("Bearer abc");
    expect(Object.keys(init.headers).map((k) => k.toLowerCase())).not.toContain("x-user-id");
    expect(url).not.toContain("abc");
  });

  it("shows the card, dates, status above notes and the online footer", async () => {
    page({ fetch: async () => ok() });
    const region = await screen.findByRole("region", { name: "Detalhes da colmeia 3" });
    expect(screen.getByRole("heading", { level: 1, name: "Bem-vindo ao Meliponário Isobe" })).toBeTruthy();
    expect(region.textContent).toContain("Jataí");
    expect(region.textContent).toContain("Tetragonisca angustula");
    expect(region.textContent).toContain("20/02/2025");
    expect(region.textContent).toContain("28/09/2026 · há 71 dias");
    expect(region.textContent.indexOf("Status")).toBeLessThan(region.textContent.indexOf("Notas"));
    expect(region.textContent).toContain("Recuperando");
    expect(region.textContent).toContain("Poucos potes de pólen.");
    expect(screen.getByRole("status").textContent).toBe("Com conexão");
    expect(document.title).toBe("Colmeia 3 · Meliponário Isobe");
  });

  it("has no close button, map, WhatsApp link or QR label", async () => {
    const { container } = page({ fetch: async () => ok() });
    await screen.findByRole("region", { name: "Detalhes da colmeia 3" });
    expect(screen.queryByRole("button", { name: "Fechar detalhes" })).toBeNull();
    expect(screen.queryByRole("application")).toBeNull();
    expect(screen.queryByRole("link")).toBeNull();
    expect(container.textContent).not.toContain("Colmeia por QR");
    expect(container.textContent).not.toContain("!");
  });

  it("shows hive 7 from the cache after one load of hive 3", async () => {
    const storage = memory();
    const first = page({ storage, fetch: async () => ok() });
    await screen.findByRole("region", { name: "Detalhes da colmeia 3" });
    first.unmount();
    page({ storage, path: "/hives/10/7", fetch: reject });
    await screen.findByRole("region", { name: "Detalhes da colmeia 7" });
  });

  it("does not use a cache older than 30 days", async () => {
    const storage = seeded(NOW - 31 * DAY);
    page({ storage, path: "/hives/10/7", fetch: reject });
    expect(await screen.findByText("Sem internet agora.")).toBeTruthy();
  });

  it("shows the loading state on first load", () => {
    page({ fetch: () => new Promise(() => {}) });
    expect(screen.getByRole("status").textContent).toBe("Carregando colmeias…");
    expect(screen.getByText(/Estamos guardando todas as colmeias deste meliponário/)).toBeTruthy();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Bem-vindo ao Bombus");
  });

  it("keeps the footer empty while a cached card waits for the request", async () => {
    page({ storage: seeded(), fetch: () => new Promise(() => {}) });
    await screen.findByRole("region", { name: "Detalhes da colmeia 3" });
    expect(screen.getByRole("status").textContent).toBe("");
  });
});

describe("HivePage offline and failures", () => {
  it("shows the card with the offline footer when fetch rejects with a cache", async () => {
    page({ storage: seeded(), fetch: reject });
    await screen.findByRole("region", { name: "Detalhes da colmeia 3" });
    await waitFor(() =>
      expect(screen.getByRole("status").textContent).toBe("Sem conexão · dados de 05/12 às 14:30"),
    );
  });

  it("shows the no-cache offline screen and the retry refetches", async () => {
    const fetch = vi.fn().mockRejectedValueOnce(new TypeError("Failed to fetch")).mockResolvedValueOnce(ok());
    page({ fetch });
    expect(await screen.findByText("Sem internet agora.")).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toContain("Abra este link uma vez com conexão.");
    fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
    await screen.findByRole("region", { name: "Detalhes da colmeia 3" });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("skips the request when the browser is offline", async () => {
    setOnline(false);
    const fetch = vi.fn();
    page({ storage: seeded(), fetch });
    await screen.findByRole("region", { name: "Detalhes da colmeia 3" });
    expect(fetch).not.toHaveBeenCalled();
    expect(screen.getByRole("status").textContent).toContain("Sem conexão · dados de");
  });

  it.each([401, 403, 404])("shows the generic error on %i and clears the cache", async (code) => {
    const storage = seeded();
    page({ storage, fetch: async () => status(code) });
    expect(await screen.findByRole("heading", { level: 1, name: "Bombus - assistente de manejo" })).toBeTruthy();
    expect(screen.getByText("Algo deu errado.")).toBeTruthy();
    expect(screen.getByText("Tente de novo em alguns instantes.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Tentar novamente" })).toBeTruthy();
    expect(storage.map.has(cacheKey("10"))).toBe(false);
    expect(document.body.textContent).not.toContain(String(code));
  });

  it("shows the generic error on 500 without a cache", async () => {
    page({ fetch: async () => status(500) });
    expect(await screen.findByText("Algo deu errado.")).toBeTruthy();
  });

  it("keeps the card with the offline footer on 500 with a cache", async () => {
    page({ storage: seeded(), fetch: async () => status(500) });
    await screen.findByRole("region", { name: "Detalhes da colmeia 3" });
    await waitFor(() => expect(screen.getByRole("status").textContent).toContain("Sem conexão · dados de"));
  });

  it("makes no request without a token and uses the cache", async () => {
    const fetch = vi.fn();
    page({ hash: "", storage: seeded(), fetch });
    await screen.findByRole("region", { name: "Detalhes da colmeia 3" });
    expect(fetch).not.toHaveBeenCalled();
    expect(screen.getByRole("status").textContent).toContain("Sem conexão");
  });

  it("shows the generic error without a token and without a cache", async () => {
    const fetch = vi.fn();
    page({ hash: "", fetch });
    expect(await screen.findByText("Algo deu errado.")).toBeTruthy();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("shows the generic error for a malformed path", async () => {
    const fetch = vi.fn();
    page({ path: "/hives/abc/3", fetch });
    expect(await screen.findByText("Algo deu errado.")).toBeTruthy();
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe("HivePage unknown code", () => {
  it("shows the message and a WhatsApp link outside the alert box", async () => {
    page({ path: "/hives/10/99", fetch: async () => ok() });
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("Código não cadastrado.");
    expect(alert.textContent).toContain("Cadastre a colmeia pelo WhatsApp.");
    const link = screen.getByRole("link", { name: /Abrir WhatsApp/ });
    expect(link.getAttribute("href")).toBe(WHATSAPP_URL);
    expect(alert.contains(link)).toBe(false);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain("Meliponário Isobe");
  });
});

describe("app.css", () => {
  const css = rawCss.replace(/\/\*[\s\S]*?\*\//g, "");

  function reducedBlock() {
    const start = css.indexOf("@media (prefers-reduced-motion: reduce)");
    expect(start).toBeGreaterThan(-1);
    let depth = 0;
    for (let i = css.indexOf("{", start); i < css.length; i += 1) {
      if (css[i] === "{") depth += 1;
      if (css[i] === "}") depth -= 1;
      if (depth === 0) return css.slice(start, i + 1);
    }
    return "";
  }

  it("cancels every animation under prefers-reduced-motion", () => {
    const reduced = reducedBlock();
    const outside = css.replace(reduced, "");
    const rules = [...outside.matchAll(/([^{}]+)\{([^{}]*\banimation\s*:[^{}]*)\}/g)];
    expect(rules.length).toBeGreaterThanOrEqual(5);
    for (const [, selector] of rules) {
      for (const one of selector.split(",").map((s) => s.trim())) {
        expect(reduced, one).toContain(one);
      }
    }
    expect(reduced).toMatch(/animation\s*:\s*none/);
  });

  it("colours the footer dots with status tokens and has no hex colours", () => {
    expect(css).toMatch(/\.qr-foot__dot--on\s*\{[^}]*var\(--status-stable\)/);
    expect(css).toMatch(/\.qr-foot__dot--off\s*\{[^}]*var\(--status-recovering\)/);
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });
});

describe("HivePage header", () => {
  it("fits the line again on resize", async () => {
    const { container } = page({ fetch: async () => ok() });
    await screen.findByRole("region", { name: "Detalhes da colmeia 3" });
    const h1 = within(container).getByRole("heading", { level: 1 });
    expect(h1.style.fontSize).toBe("34px");
    Object.defineProperty(h1, "scrollWidth", { configurable: true, get: () => 400 });
    Object.defineProperty(h1, "clientWidth", { configurable: true, get: () => 200 });
    window.dispatchEvent(new Event("resize"));
    await waitFor(() => expect(h1.style.fontSize).toBe("9px"));
  });
});

describe("HivePage review fixes", () => {
  it("shows loading, not unknown code, while a stale cache lacks the code", async () => {
    let resolve;
    const fetch = vi.fn(() => new Promise((r) => { resolve = r; }));
    page({ storage: seeded(), path: "/hives/10/15", fetch });
    expect(screen.getByText("Carregando colmeias…")).toBeTruthy();
    expect(screen.queryByText("Código não cadastrado.")).toBeNull();
    resolve(ok({ ...SNAPSHOT, hives: [...SNAPSHOT.hives, { code: "15", status: "stable" }] }));
    await screen.findByRole("region", { name: "Detalhes da colmeia 15" });
  });

  it("shows unknown code from the cache when the request fails", async () => {
    page({ storage: seeded(), path: "/hives/10/15", fetch: reject });
    expect(await screen.findByText("Código não cadastrado.")).toBeTruthy();
  });

  it("treats a stalled body as a network failure (cache, then none)", async () => {
    vi.useFakeTimers();
    try {
      const stalled = (init) => ({
        ok: true,
        status: 200,
        json: () => new Promise((_, rej) => {
          init.signal.addEventListener("abort", () => rej(new DOMException("aborted", "AbortError")));
        }),
      });
      const withCache = page({ storage: seeded(), fetch: async (_u, init) => stalled(init) });
      await vi.advanceTimersByTimeAsync(15001);
      expect(screen.getByRole("status").textContent).toContain("Sem conexão · dados de");
      withCache.unmount();
      page({ fetch: async (_u, init) => stalled(init) });
      await vi.advanceTimersByTimeAsync(15001);
      expect(screen.getByText("Sem internet agora.")).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });

  it("shows offline with no cache straight away, without fetching", () => {
    setOnline(false);
    const fetch = vi.fn();
    page({ fetch });
    expect(screen.getByText("Sem internet agora.")).toBeTruthy();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("starts from the cache with no loading flash when offline", () => {
    setOnline(false);
    page({ storage: seeded(), fetch: vi.fn() });
    expect(screen.queryByText("Carregando colmeias…")).toBeNull();
    expect(screen.getByRole("region", { name: "Detalhes da colmeia 3" })).toBeTruthy();
  });

  it("keeps the title Bombus on non-ready screens", async () => {
    page({ fetch: async () => status(404) });
    await screen.findByText("Algo deu errado.");
    expect(document.title).toBe("Bombus");
    cleanup();
    page({ fetch: () => new Promise(() => {}) });
    expect(document.title).toBe("Bombus");
  });
});
