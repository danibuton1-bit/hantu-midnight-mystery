import { describe, expect, it } from "vitest";
import { primeLevel, primeLabel } from "./prime";

describe("prime level", () => {
  it("starts at Prime 1 with no top up", () => expect(primeLevel(0)).toBe(1));
  it("1-1000 diamonds is Prime 2", () => { expect(primeLevel(1)).toBe(2); expect(primeLevel(1000)).toBe(2); });
  it("1001 diamonds is Prime 3", () => expect(primeLevel(1001)).toBe(3));
  it("caps at 5 shown as V", () => { expect(primeLevel(999999)).toBe(5); expect(primeLabel(primeLevel(3001))).toBe("V"); });
});
