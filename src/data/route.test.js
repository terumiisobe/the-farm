import { describe, expect, it } from "vitest";
import { parseRoute } from "./route.js";

describe("parseRoute", () => {
  it("reads id, code and token from a hive link", () => {
    expect(parseRoute("/hives/10/12", "#t=abc")).toEqual({
      kind: "hive",
      meliponarioId: "10",
      code: "12",
      token: "abc",
    });
  });

  it("allows a trailing slash", () => {
    expect(parseRoute("/hives/10/12/", "#t=abc")).toEqual(parseRoute("/hives/10/12", "#t=abc"));
  });

  it("decodes %20 in the code", () => {
    expect(parseRoute("/hives/10/A%2012", "#t=abc")).toMatchObject({ code: "A 12" });
  });

  it("gives a null token when t is missing or empty", () => {
    expect(parseRoute("/hives/10/12", "")).toMatchObject({ kind: "hive", token: null });
    expect(parseRoute("/hives/10/12", "#x=1")).toMatchObject({ token: null });
    expect(parseRoute("/hives/10/12", "#t=")).toMatchObject({ token: null });
  });

  it("keeps + in the token", () => {
    expect(parseRoute("/hives/10/12", "#t=ab+cd")).toMatchObject({ token: "ab+cd" });
    expect(parseRoute("/hives/10/12", "#x=1&t=a%2Bb")).toMatchObject({ token: "a+b" });
  });

  it("flags malformed hive paths", () => {
    expect(parseRoute("/hives/abc/12", "#t=a")).toEqual({ kind: "invalid-hive" });
    expect(parseRoute("/hives/10", "#t=a")).toEqual({ kind: "invalid-hive" });
    expect(parseRoute("/hives/10/12/x", "#t=a")).toEqual({ kind: "invalid-hive" });
    expect(parseRoute("/hives/10/%E0%A4%A", "#t=a")).toEqual({ kind: "invalid-hive" });
    expect(parseRoute("/hives/10/%20", "#t=a")).toEqual({ kind: "invalid-hive" });
  });

  it("treats everything else as the dashboard", () => {
    expect(parseRoute("/", "")).toEqual({ kind: "dashboard" });
    expect(parseRoute("/anything", "#t=a")).toEqual({ kind: "dashboard" });
  });
});
