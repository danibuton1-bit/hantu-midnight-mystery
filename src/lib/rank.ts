// Original rank tiers (Hantu Malam theme) and level from experience points.
export const RANKS = [
  { id: "saksi", nama: "Saksi Awam", min: 0, color: "#b07a4a" },
  { id: "penyintas", nama: "Penyintas Malam", min: 300, color: "#c9ccd3" },
  { id: "lentera", nama: "Penjaga Lentera", min: 800, color: "#e8b730" },
  { id: "gaib", nama: "Penakluk Gaib", min: 1600, color: "#c4121f" },
  { id: "bayang", nama: "Pendekar Bayang", min: 2800, color: "#9b5cff" },
  { id: "sesepuh", nama: "Sesepuh Malam", min: 4500, color: "#ffcf4a" },
] as const;
export type Rank = (typeof RANKS)[number];
export function rankFor(rp: number): Rank {
  let r: Rank = RANKS[0];
  for (const x of RANKS) if (rp >= x.min) r = x;
  return r;
}
export const XP_PER_LEVEL = 500;
export const levelFor = (xp: number) => Math.floor(Math.max(0, xp) / XP_PER_LEVEL) + 1;
