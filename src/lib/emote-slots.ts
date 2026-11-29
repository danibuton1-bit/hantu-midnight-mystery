// Emotes equipped on the emote wheel (stored per device). The lobby wheel shows only these.
import { EMOTES } from "./emotes";
export const SLOT_COUNT = 6;
const KEY = "hm-emote-slots";
export const DEFAULT_SLOTS = EMOTES.slice(0, SLOT_COUNT).map((e) => e.id as string);
const valid = (id: unknown): id is string => typeof id === "string" && EMOTES.some((e) => e.id === id);
export function getSlots(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null") as unknown;
    if (Array.isArray(v) && v.length === SLOT_COUNT && v.every(valid)) return v;
  } catch { /* ignore */ }
  return [...DEFAULT_SLOTS];
}
export function setSlots(s: string[]) { localStorage.setItem(KEY, JSON.stringify(s)); }
/** Put an emote in a slot; if it was already in another slot the two swap. */
export function equip(slots: string[], slot: number, id: string): string[] {
  const out = [...slots]; const prev = out.indexOf(id);
  if (prev >= 0) out[prev] = out[slot]!;
  out[slot] = id;
  return out;
}
