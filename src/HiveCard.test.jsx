import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import HiveCard from "./HiveCard.jsx";

afterEach(cleanup);

const today = "2024-09-10";
const hive = {
  code: "10",
  lat: 0,
  lng: 0,
  status: "recovering",
  addedAt: "2024-08-14",
  lastInspection: "2024-09-01",
  notes: "Colônia forte.",
};

function show(props = {}) {
  return render(<HiveCard hive={hive} today={today} onClose={() => {}} {...props} />);
}

describe("HiveCard (desktop)", () => {
  it("shows the named region with code, badge, dates and notes", () => {
    show();
    const region = screen.getByRole("region", { name: "Detalhes da colmeia 10" });
    expect(region.textContent).toContain("Colmeia");
    expect(region.textContent).toContain("10");
    expect(region.textContent).toContain("Recuperando");
    expect(region.textContent).toContain("Adicionada em");
    expect(region.textContent).toContain("14/08/2024");
    expect(region.textContent).toContain("Última revisão em");
    expect(region.textContent).toContain("01/09/2024 · há 9 dias");
    expect(region.textContent).toContain("Notas");
    expect(region.textContent).toContain("Colônia forte.");
  });

  it("has no removed fields or instructional copy", () => {
    const { container } = show({ hive: { ...hive, section: "A", box: "Caixa INPA" } });
    expect(container.textContent).not.toMatch(/Setor|Caixa|Divisões|Ver ficha|toque/i);
    expect(screen.queryByRole("button", { name: "Ver ficha" })).toBeNull();
  });

  it("shows dashes and 'Sem notas.' when data is missing", () => {
    show({ hive: { code: "3", lat: 0, lng: 0, status: "stable", notes: "" } });
    expect(screen.getAllByText("—")).toHaveLength(2);
    expect(screen.getByText("Sem notas.")).toBeTruthy();
  });

  it("renders the species chip only when the hive has species", () => {
    const { rerender } = show();
    expect(screen.queryByText("Mandaçaia")).toBeNull();
    rerender(
      <HiveCard
        hive={{ ...hive, species: "Mandaçaia", scientificName: "Melipona quadrifasciata" }}
        today={today}
        onClose={() => {}}
      />,
    );
    expect(screen.getByText("Mandaçaia")).toBeTruthy();
    expect(screen.getByText("Melipona quadrifasciata").tagName).toBe("EM");
  });

  it("renders up to 3 visits only when the hive has visits", () => {
    const { rerender } = show();
    expect(screen.queryByText("Últimas revisões")).toBeNull();
    const visits = [
      { date: "2024-09-01", note: "a" },
      { date: "2024-08-20", note: "b" },
      { date: "2024-08-10", note: "c" },
      { date: "2024-07-01", note: "d" },
    ];
    rerender(<HiveCard hive={{ ...hive, visits }} today={today} onClose={() => {}} />);
    expect(screen.getByText("Últimas revisões")).toBeTruthy();
    expect(screen.getByText("20/08/2024")).toBeTruthy();
    expect(screen.queryByText("01/07/2024")).toBeNull();
  });

  it("calls onClose from Fechar detalhes", () => {
    const onClose = vi.fn();
    show({ onClose });
    fireEvent.click(screen.getByRole("button", { name: "Fechar detalhes" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("keeps heading levels contiguous under the page h1", () => {
    show();
    const levels = screen.getAllByRole("heading").map((h) => Number(h.tagName[1]));
    expect(levels[0]).toBe(2);
    expect(levels).not.toContain(1);
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("10");
    expect(screen.getByRole("heading", { level: 2, name: "Colmeia 10" })).toBeTruthy();
  });

  it("has no grab bar on desktop", () => {
    show();
    expect(screen.queryByRole("button", { name: /ficha/ })).toBeNull();
  });
});

describe("HiveCard (phone sheet)", () => {
  const withSpecies = { ...hive, species: "Mandaçaia" };

  it("opens expanded and toggles with the grab bar button", () => {
    show({ narrow: true, hive: withSpecies });
    const bar = screen.getByRole("button", { name: "Recolher ficha" });
    expect(bar.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText("Notas")).toBeTruthy();

    fireEvent.click(bar);
    const open = screen.getByRole("button", { name: "Abrir ficha" });
    expect(open.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByText("Notas")).toBeNull();
    expect(screen.queryByText("Adicionada em")).toBeNull();
    expect(screen.queryByText("Colônia forte.")).toBeNull();

    fireEvent.click(open);
    expect(screen.getByRole("button", { name: "Recolher ficha" })).toBeTruthy();
    expect(screen.getByText("Notas")).toBeTruthy();
  });

  it("keeps the summary row and close button when collapsed", () => {
    const onClose = vi.fn();
    show({ narrow: true, hive: withSpecies, onClose });
    fireEvent.click(screen.getByRole("button", { name: "Recolher ficha" }));
    const region = screen.getByRole("region", { name: "Detalhes da colmeia 10" });
    expect(region.textContent).toContain("10");
    expect(region.textContent).toContain("Recuperando");
    expect(region.textContent).toContain("Mandaçaia · revisada há 9 dias");
    fireEvent.click(screen.getByRole("button", { name: "Fechar detalhes" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("never offers Ver ficha", () => {
    show({ narrow: true });
    expect(screen.queryByRole("button", { name: "Ver ficha" })).toBeNull();
  });
});

describe("HiveCard (page variant, no onClose)", () => {
  it("has no close button and no grab bar, even when narrow", () => {
    show({ onClose: undefined, narrow: true });
    expect(screen.queryByRole("button", { name: "Fechar detalhes" })).toBeNull();
    expect(screen.queryByRole("button", { name: /Recolher ficha|Abrir ficha/ })).toBeNull();
    expect(screen.getByRole("region", { name: "Detalhes da colmeia 10" })).toBeTruthy();
  });

  it("puts the Status row with the badge above Notas", () => {
    const { container } = show({ onClose: undefined });
    const text = container.textContent;
    expect(text.indexOf("Status")).toBeGreaterThan(-1);
    expect(text.indexOf("Status")).toBeLessThan(text.indexOf("Notas"));
    expect(text).toContain("Recuperando");
  });
});
