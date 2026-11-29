import { describe, expect, it } from "vitest";
import { newWeapon, reloadWeapon, shootWeapon, updateWeapon } from "./hunter-weapon";
describe("Mark 23 ammunition", () => {
  it("allows exactly seven shots per magazine", () => {
    const w = newWeapon();
    for (let i = 0; i < 7; i++) expect(shootWeapon(w, i * 400)).toBe(true);
    expect(w.ammo).toBe(0); expect(shootWeapon(w, 3000)).toBe(false);
  });
  it("blocks shots until the full 3.2 second reload finishes", () => {
    const w = newWeapon(); shootWeapon(w, 0); expect(reloadWeapon(w, 500)).toBe(true);
    expect(shootWeapon(w, 3699)).toBe(false); updateWeapon(w, 3700);
    expect(w.ammo).toBe(7); expect(shootWeapon(w, 3700)).toBe(true);
  });
  it("has unlimited spare magazines", () => {
    const w = newWeapon(); let now = 0;
    for (let cycle = 0; cycle < 200; cycle++) {
      for (let i = 0; i < 7; i++) { expect(shootWeapon(w, now)).toBe(true); now += 400; }
      expect(reloadWeapon(w, now)).toBe(true); now += 3200; updateWeapon(w, now);
      expect(w.ammo).toBe(7);
    }
  });
});