import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import Dashboard from "./Dashboard.jsx";
import example from "./data/example-farm.json";
import { toHive } from "./data/statusMap.js";
import css from "./app.css?raw";
import "./app.css";

const WHATSAPP_URL = "https://wa.me/5511999999999";
const NEW_TAB_NAME = "WhatsApp (abre o WhatsApp em uma nova aba)";

const sections = [
  {
    id: "A",
    name: "Norte",
    polygon: [
      [-23.55, -46.64],
      [-23.54, -46.64],
      [-23.54, -46.62],
    ],
  },
];

function readyView(basemapStatus = null) {
  return {
    phase: "ready",
    farm: {
      name: "Meliponário Isobe",
      address: "",
      updatedAt: null,
      hives: [{ code: "12", lat: -23.55, lng: -46.63, status: "stable" }],
      offMap: [],
      sections,
    },
    basemap: { attribution: "Imagem de satélite: exemplo" },
    basemapStatus,
  };
}

function show(view = readyView()) {
  return render(<Dashboard view={view} whatsappUrl={WHATSAPP_URL} onRetry={() => {}} />);
}

afterEach(() => {
  cleanup();
});

describe("Dashboard", () => {
  it("shows the farm name and one header WhatsApp link on a fluid map", () => {
    const { container } = show();
    const header = screen.getByRole("banner");

    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Meliponário Isobe");
    expect(header.textContent.replace(/\s+/g, "")).toBe("MeliponárioIsobeWhatsApp");
    expect(container.querySelector('img[src="/assets/bombus-bee-transparent.png"]')).toBeNull();

    const links = container.querySelectorAll("a.wa-header");
    expect(Array.from(links).map((link) => link.getAttribute("href"))).toEqual([WHATSAPP_URL]);
    expect(header.contains(links[0])).toBe(true);

    const map = container.querySelector(".bb-map");
    expect(map.style.height).toBe("100%");
    expect(map.parentElement.contains(links[0])).toBe(false);
    expect(container.querySelector(".map-build")).toBeNull();
  });

  it("names the WhatsApp control as a new tab and keeps a usable hit target", () => {
    show();
    const link = screen.getByRole("link", { name: NEW_TAB_NAME });

    expect(link.getAttribute("href")).toBe(WHATSAPP_URL);
    expect(link.getAttribute("target")).toBe("_blank");

    const style = getComputedStyle(link);
    expect(style.minWidth).toBe("44px");
    expect(style.minHeight).toBe("52px");
  });

  it("keeps an empty basemap status before the map until a failure line is set", () => {
    const failure = "Satélite ao vivo indisponível. Mostrando a imagem salva da propriedade.";
    const { rerender, container } = show();
    const status = screen.getByRole("status");
    const map = container.querySelector(".bb-map");

    expect(status.textContent).toBe("");
    expect(map.previousElementSibling).toBe(status);
    expect(map.nextElementSibling).toBeNull();
    expect(container.querySelector(".map-build")).toBeNull();

    rerender(<Dashboard view={readyView(failure)} whatsappUrl={WHATSAPP_URL} onRetry={() => {}} />);

    expect(screen.getByRole("status")).toBe(status);
    expect(status.textContent).toBe(failure);
    expect(container.querySelector(".map-build")).toBeNull();
  });

  it("hides page scroll on the dashboard shell", () => {
    const { container } = show();
    const page = container.querySelector(".page");

    expect(getComputedStyle(page).overflow).toBe("hidden");
    expect(getComputedStyle(document.documentElement).overflow).toBe("hidden");
    expect(getComputedStyle(document.body).overflow).toBe("hidden");
  });
});

const realRect = HTMLElement.prototype.getBoundingClientRect;
const TODAY = "2026-09-25";

function sizedRect() {
  return {
    width: 1000, height: 700, top: 0, left: 0, right: 1000, bottom: 700, x: 0, y: 0,
    toJSON() { return {}; },
  };
}

function fixtureView(overrides = {}) {
  const hives = example.hives.map(toHive);
  return {
    phase: "ready",
    farm: {
      name: example.farmName,
      address: "",
      updatedAt: null,
      hives,
      offMap: [],
      sections: example.sections,
    },
    basemap: { attribution: "Imagem da propriedade" },
    basemapStatus: null,
    ...overrides,
  };
}

function stubNarrow(matches) {
  vi.stubGlobal("matchMedia", (query) => ({
    matches,
    media: query,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
  }));
}

function showReady(view = fixtureView(), props = {}) {
  HTMLElement.prototype.getBoundingClientRect = sizedRect;
  return render(
    <Dashboard view={view} whatsappUrl={WHATSAPP_URL} onRetry={() => {}} today={TODAY} {...props} />,
  );
}

const hive10 = () => screen.getByRole("button", { name: /Colmeia 10, Recuperando/ });

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  HTMLElement.prototype.getBoundingClientRect = realRect;
});

describe("Dashboard header", () => {
  it("renders no address paragraph when address is empty or blank", () => {
    const { container, rerender } = show();
    expect(container.querySelector(".top__address")).toBeNull();
    const blank = readyView();
    blank.farm.address = "   ";
    rerender(<Dashboard view={blank} whatsappUrl={WHATSAPP_URL} onRetry={() => {}} />);
    expect(container.querySelector(".top__address")).toBeNull();
  });

  it("renders the address under the name when present", () => {
    const view = readyView();
    view.farm.address = "Estrada Exemplo";
    show(view);
    expect(screen.getByText("Estrada Exemplo")).toBeTruthy();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Meliponário Isobe");
  });

  it.each([
    ["loading", { phase: "loading" }],
    ["unauthorized", { phase: "failed", reason: "unauthorized" }],
    ["not-found", { phase: "failed", reason: "not-found" }],
    ["unavailable", { phase: "failed", reason: "unavailable" }],
  ])("shows Bombus and no address while %s", (_name, view) => {
    const { container } = show(view);
    expect(screen.getByRole("heading", { level: 1, name: "Bombus" })).toBeTruthy();
    expect(container.querySelector(".top__address")).toBeNull();
    expect(screen.getByRole("link", { name: NEW_TAB_NAME }).getAttribute("href")).toBe(WHATSAPP_URL);
  });

  it.each([
    ["ready", readyView()],
    ["loading", { phase: "loading" }],
    ["unavailable", { phase: "failed", reason: "unavailable" }],
    ["unauthorized", { phase: "failed", reason: "unauthorized" }],
  ])("keeps decorative SVGs aria-hidden while %s", (_name, view) => {
    const { container } = show(view);
    const svgs = container.querySelectorAll("svg");
    expect(svgs.length).toBeGreaterThan(0);
    for (const svg of svgs) {
      const hidden = svg.closest('[aria-hidden="true"]') || svg.closest("a, button");
      expect(hidden, svg.outerHTML.slice(0, 60)).toBeTruthy();
    }
    if (view.phase !== "ready") {
      expect(container.querySelector(".notice-art").getAttribute("aria-hidden")).toBe("true");
      expect(container.querySelector(".notice-pots").getAttribute("aria-hidden")).toBe("true");
    }
  });
});

describe("Dashboard notice states", () => {
  it("shows the loading status without an action", () => {
    show({ phase: "loading" });
    expect(screen.getByRole("status").textContent).toBe("Carregando colmeias…");
    expect(screen.queryByRole("button", { name: "Tentar novamente" })).toBeNull();
  });

  it.each([
    ["unauthorized", "Não foi possível confirmar seu acesso a este meliponário."],
    ["not-found", "Não encontramos este meliponário ou você não tem acesso a ele."],
  ])("shows the %s alert without retry", (reason, text) => {
    show({ phase: "failed", reason });
    expect(screen.getByRole("alert").textContent).toBe(text);
    expect(screen.queryByRole("button", { name: "Tentar novamente" })).toBeNull();
  });

  it("offers Tentar novamente only when unavailable", () => {
    const onRetry = vi.fn();
    render(
      <Dashboard
        view={{ phase: "failed", reason: "unavailable" }}
        whatsappUrl={WHATSAPP_URL}
        onRetry={onRetry}
      />,
    );
    expect(screen.getByRole("alert").textContent).toBe("Não foi possível carregar as colmeias agora.");
    fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

describe("Dashboard legend and hive card (desktop)", () => {
  it("shows the legend total and per-status rows, never setores", () => {
    const { container } = showReady();
    const legend = container.querySelector(".map-legend");
    expect(within(legend).getByText("21 colmeias ao todo")).toBeTruthy();
    expect(within(legend).getAllByRole("listitem").length).toBeGreaterThan(0);
    expect(legend.textContent).not.toMatch(/setor/i);
  });

  it("drops the per-status filter toggles", () => {
    const { container } = showReady();
    expect(within(container.querySelector(".map-legend")).queryAllByRole("button")).toHaveLength(0);
    // The vendored legend (with its toggles) is hidden by CSS, so it is not in the accessibility tree.
    expect(screen.queryByRole("button", { name: /Ocultar|Mostrar/ })).toBeNull();
  });

  it("opens the hive card with dates and none of the removed fields", () => {
    showReady();
    expect(screen.queryByRole("region", { name: "Detalhes da colmeia 10" })).toBeNull();
    fireEvent.click(hive10());
    const region = screen.getByRole("region", { name: "Detalhes da colmeia 10" });
    expect(region.textContent).toContain("Adicionada em");
    expect(region.textContent).toContain("01/09/2024");
    expect(region.textContent).toContain("Última revisão em");
    expect(region.textContent).toContain("22/09/2026 · há 3 dias");
    expect(region.textContent).toContain("Notas");
    // The fixture note says "Caixa úmida", so match field labels exactly rather than substrings.
    for (const label of ["Setor", "Caixa", "Divisões"]) {
      expect(within(region).queryByText(label)).toBeNull();
    }
    expect(region.textContent).not.toMatch(/Ver ficha|toque/i);
    expect(screen.queryByRole("button", { name: "Ver ficha" })).toBeNull();
  });

  it("closes with Fechar detalhes and reopens the same hive", () => {
    showReady();
    fireEvent.click(hive10());
    fireEvent.click(screen.getByRole("button", { name: "Fechar detalhes" }));
    expect(screen.queryByRole("region", { name: "Detalhes da colmeia 10" })).toBeNull();
    fireEvent.click(hive10());
    expect(screen.getByRole("region", { name: "Detalhes da colmeia 10" })).toBeTruthy();
  });

  it("closes on Escape pressed on the map", () => {
    showReady();
    fireEvent.click(hive10());
    fireEvent.keyDown(screen.getByRole("application"), { key: "Escape" });
    expect(screen.queryByRole("region", { name: "Detalhes da colmeia 10" })).toBeNull();
    fireEvent.click(hive10());
    expect(screen.getByRole("region", { name: "Detalhes da colmeia 10" })).toBeTruthy();
  });
});

describe("Dashboard Escape outside the map surface", () => {
  it.each([
    ["Fechar detalhes", () => screen.getByRole("button", { name: "Fechar detalhes" })],
    ["Aproximar", () => screen.getByRole("button", { name: "Aproximar" })],
  ])("keeps the map in sync when Escape is pressed on %s", (_label, target) => {
    showReady();
    fireEvent.click(hive10());
    fireEvent.keyDown(target(), { key: "Escape" });
    expect(screen.queryByRole("region", { name: "Detalhes da colmeia 10" })).toBeNull();
    fireEvent.click(hive10());
    expect(screen.getByRole("region", { name: "Detalhes da colmeia 10" })).toBeTruthy();
  });

  it("keeps the map in sync when Escape is pressed on the phone grab bar", () => {
    stubNarrow(true);
    showReady();
    fireEvent.click(hive10());
    fireEvent.keyDown(screen.getByRole("button", { name: "Recolher ficha" }), { key: "Escape" });
    expect(screen.queryByRole("region", { name: "Detalhes da colmeia 10" })).toBeNull();
    fireEvent.click(hive10());
    expect(screen.getByRole("region", { name: "Detalhes da colmeia 10" })).toBeTruthy();
  });

  it("leaves focus alone when Escape is pressed on a zoom button with no card open", () => {
    showReady();
    const zoomIn = screen.getByRole("button", { name: "Aproximar" });
    zoomIn.focus();
    expect(document.activeElement).toBe(zoomIn);
    fireEvent.keyDown(zoomIn, { key: "Escape" });
    expect(document.activeElement).toBe(zoomIn);
  });

  it("returns focus to the map surface after closing the card", () => {
    showReady();
    fireEvent.click(hive10());
    const close = screen.getByRole("button", { name: "Fechar detalhes" });
    close.focus();
    fireEvent.click(close);
    expect(document.activeElement).toBe(screen.getByRole("application"));
  });
});

describe("Dashboard (phone)", () => {
  it("moves the zoom controls below the floating header card", () => {
    stubNarrow(true);
    const { container } = showReady();
    const controls = container.querySelector(".bb-map__controls");
    expect(controls).toBeTruthy();
    // jsdom cannot resolve calc(var()), so assert the rule text instead.
    expect(css).toMatch(/\.is-narrow[^{}]*\.bb-map__controls\s*\{[^}]*top:\s*calc\([^;]*--app-phone-header/);
  });

  it("puts the total in the header card, no legend, and WhatsApp below the map", () => {
    stubNarrow(true);
    const { container } = showReady();
    const header = screen.getByRole("banner");
    expect(within(header).getByText("21 colmeias ao todo")).toBeTruthy();
    expect(container.querySelector(".map-legend")).toBeNull();
    expect(container.querySelector(".top__address")).toBeNull();

    const link = screen.getByRole("link", { name: NEW_TAB_NAME });
    expect(header.contains(link)).toBe(false);
    expect(container.querySelector(".map-stage").contains(link)).toBe(false);
  });

  it("opens the sheet expanded, collapses it and closes it", () => {
    stubNarrow(true);
    showReady();
    fireEvent.click(hive10());
    const bar = screen.getByRole("button", { name: "Recolher ficha" });
    expect(bar.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(bar);
    expect(screen.getByRole("button", { name: "Abrir ficha" }).getAttribute("aria-expanded")).toBe("false");
    const region = screen.getByRole("region", { name: "Detalhes da colmeia 10" });
    expect(within(region).queryByText("Notas")).toBeNull();
    expect(screen.queryByRole("button", { name: "Ver ficha" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Fechar detalhes" }));
    expect(screen.queryByRole("region", { name: "Detalhes da colmeia 10" })).toBeNull();
  });
});

describe("app.css", () => {
  const stripped = css.replace(/\/\*[\s\S]*?\*\//g, "");

  it("uses tokens for spacing (no raw 2px/40px spacing values)", () => {
    expect(stripped).not.toMatch(/(gap|outline-offset|right|left|top|bottom|margin|padding)\s*:[^;]*\b(2|40)px/);
  });

  it("has no hex colours or rgb()/rgba() values", () => {
    expect(stripped).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(stripped).not.toMatch(/rgba?\(/i);
  });

  it("draws no solid borders on the restyled surfaces", () => {
    const blocks = stripped.split("}").filter((block) =>
      /(\.top|\.wa-header|\.map-stage|\.map-legend|\.hive-card|\.hive-sheet|\.notice)/.test(block.split("{")[0]),
    );
    expect(blocks.length).toBeGreaterThan(5);
    for (const block of blocks) {
      expect(block, block.trim().slice(0, 60)).not.toMatch(/border[^:;]*:[^;]*solid/);
    }
  });
});
