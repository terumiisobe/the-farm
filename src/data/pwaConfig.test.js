import { describe, expect, it } from "vitest";
import pwa from "../../pwa.config.js";

describe("pwa.config", () => {
  it("serves deep links offline through index.html", () => {
    expect(pwa.workbox.navigateFallback).toBe("index.html");
    expect(pwa.registerType).toBe("autoUpdate");
  });

  it("precaches js, css, html and woff2", () => {
    const globs = pwa.workbox.globPatterns.join(" ");
    for (const ext of ["js", "css", "html", "woff2"]) expect(globs).toContain(ext);
  });

  it("excludes the farm basemap and has no runtime caching", () => {
    expect(pwa.workbox.globIgnores.join(" ")).toContain("farm-basemap.png");
    expect(pwa.workbox.runtimeCaching).toBeUndefined();
  });

  it("is a standalone pt-BR Bombus app and off in dev", () => {
    expect(pwa.manifest).toMatchObject({ name: "Bombus", lang: "pt-BR", display: "standalone" });
    expect(pwa.devOptions.enabled).toBe(false);
  });
});
