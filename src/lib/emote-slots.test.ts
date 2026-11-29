import { describe, expect, it } from "vitest";
import { equip } from "./emote-slots";
import { isKodeId } from "./account";
import { rankFor } from "./rank";

describe("emote wheel slots", () => {
  it("swaps when an equipped emote moves to another slot", () => {
    expect(equip(["wave", "dance", "laugh"], 0, "laugh")).toEqual(["laugh", "dance", "wave"]);
  });
});
describe("ID number", () => {
  it("accepts 6 digits and old HM codes", () => {
    expect(isKodeId("742109")).toBe(true);
    expect(isKodeId("HM-1234")).toBe(true);
    expect(isKodeId("74210")).toBe(false);
  });
});
describe("ranks", () => {
  it("names tiers by points", () => {
    expect(rankFor(0).nama).toBe("Saksi Awam");
    expect(rankFor(4500).nama).toBe("Sesepuh Malam");
  });
});
