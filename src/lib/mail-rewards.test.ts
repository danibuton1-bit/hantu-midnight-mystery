import { describe, expect, it } from "vitest";
import { canClaimMail } from "./mail-rewards";
import { isCharacterLocked, STARTER_IDS, normalizeChar } from "./art";

describe("Raja Iblis testing gift", () => {
  it("offers the Raja Iblis reward until it has been claimed", () => {
    expect(canClaimMail({ reward_character: "raja_iblis", claimed: false })).toBe(true);
    expect(canClaimMail({ reward_character: "raja_iblis", claimed: true })).toBe(false);
    expect(canClaimMail({ reward_character: null })).toBe(false);
  });
  it("unlocks Raja Iblis only after it is in the account collection", () => {
    expect(isCharacterLocked("raja_iblis", [])).toBe(true);
    expect(isCharacterLocked("raja_iblis", ["raja_iblis"])).toBe(false);
    expect(STARTER_IDS).not.toContain("raja_iblis");
    expect(normalizeChar("raja_iblis")).toBe("raja_iblis");
  });
});