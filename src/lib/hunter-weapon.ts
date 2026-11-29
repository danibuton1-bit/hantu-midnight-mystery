// Wall-clock rules, shared by human and host-controlled bot hunters.
export const MAGAZINE_SIZE = 7;
export const RELOAD_MS = 3200;
export const SHOT_MS = 380;
export type WeaponState = { ammo: number; reloadUntil: number; nextShot: number };
export const newWeapon = (): WeaponState => ({ ammo: MAGAZINE_SIZE, reloadUntil: 0, nextShot: 0 });
export function updateWeapon(w: WeaponState, now: number) {
  if (w.reloadUntil && now >= w.reloadUntil) { w.ammo = MAGAZINE_SIZE; w.reloadUntil = 0; }
}
export function reloadWeapon(w: WeaponState, now: number) {
  updateWeapon(w, now);
  if (w.reloadUntil || w.ammo === MAGAZINE_SIZE) return false;
  w.reloadUntil = now + RELOAD_MS;
  return true;
}
export function shootWeapon(w: WeaponState, now: number) {
  updateWeapon(w, now);
  if (w.reloadUntil || w.ammo <= 0 || now < w.nextShot) return false;
  w.ammo--; w.nextShot = now + SHOT_MS;
  return true;
}