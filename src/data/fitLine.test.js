import { describe, expect, it } from "vitest";
import { fitLine } from "./fitLine.js";

describe("fitLine", () => {
  it("keeps 34 when it fits", () => {
    expect(fitLine(() => true)).toEqual({ size: 34, nameSize: 34 * 1.3 });
  });

  it("shrinks in 0.5px steps until it fits", () => {
    const tried = [];
    const out = fitLine((size) => {
      tried.push(size);
      return size <= 30;
    });
    expect(out.size).toBe(30);
    expect(tried.slice(0, 3)).toEqual([34, 33.5, 33]);
    expect(out.nameSize).toBeCloseTo(39);
  });

  it("never goes below 9", () => {
    expect(fitLine(() => false).size).toBe(9);
  });
});
