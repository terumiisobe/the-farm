import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import MapLegend from "./MapLegend.jsx";

afterEach(cleanup);

const hive = (status) => ({ code: "1", lat: 0, lng: 0, status });

describe("MapLegend", () => {
  it("shows the plural total and one row per present status with its count", () => {
    const hives = [hive("stable"), hive("stable"), hive("recovering"), hive("sold")];
    render(<MapLegend hives={hives} />);

    expect(screen.getByText("4 colmeias ao todo")).toBeTruthy();
    const items = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(items.map((li) => li.textContent)).toEqual(["Estável2", "Recuperando1", "Vendida1"]);
  });

  it("uses the singular for one hive", () => {
    render(<MapLegend hives={[hive("stable")]} />);
    expect(screen.getByText("1 colmeia ao todo")).toBeTruthy();
  });

  it("says zero for an empty yard and has no rows", () => {
    render(<MapLegend hives={[]} />);
    expect(screen.getByText("0 colmeias ao todo")).toBeTruthy();
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  });

  it("never mentions setores and has no toggles", () => {
    const { container } = render(<MapLegend hives={[hive("stable")]} />);
    expect(container.textContent).not.toMatch(/setor/i);
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });
});
