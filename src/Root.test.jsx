import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Root from "./Root.jsx";

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function memory() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

describe("Root", () => {
  it("renders the dashboard on /", () => {
    render(<Root location={{ pathname: "/", hash: "" }} />);
    expect(screen.getByRole("heading", { level: 1 })).toBeTruthy();
    expect(screen.queryByText(/Bem-vindo ao/)).toBeNull();
  });

  it("renders the hive page on /hives/10/3 with a token", async () => {
    const fetch = vi.fn(() => new Promise(() => {}));
    render(
      <Root
        location={{ pathname: "/hives/10/3", hash: "#t=abc" }}
        storage={memory()}
        fetch={fetch}
        apiBase="https://api.test"
      />,
    );
    expect(await screen.findByText("Carregando colmeias…")).toBeTruthy();
    expect(fetch).toHaveBeenCalledOnce();
  });
});
