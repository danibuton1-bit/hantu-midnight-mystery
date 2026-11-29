// Player progress (rank points, XP, coins, prizes) read/written only through id+kode_id RPCs.
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Profile } from "./account";
import { CHARACTERS, PRIZE_CHARS, type CharId } from "./art";

export type Stats = { rp: number; xp: number; koin: number; matches: number; wins: number; koleksi: string[]; bingkai: string | null; diamond: number; total_topup: number; prime: number };
export const EMPTY_STATS: Stats = { rp: 0, xp: 0, koin: 0, matches: 0, wins: 0, koleksi: [], bingkai: null, diamond: 0, total_topup: 0, prime: 1 };
const EVT = "hm-stats";
export const refreshStats = () => window.dispatchEvent(new Event(EVT));

export const FRAMES: Record<string, { nama: string; color: string }> = {
  "bingkai-darah": { nama: "Bingkai Darah", color: "#c4121f" },
  "bingkai-lentera": { nama: "Bingkai Lentera", color: "#e8b730" },
  "bingkai-bayang": { nama: "Bingkai Bayang", color: "#9b5cff" },
  "bingkai-sesepuh": { nama: "Bingkai Sesepuh", color: "#ffcf4a" },
};
export const SPIN_COST = 50;

export function useStats(p: Profile | null): Stats {
  const [s, setS] = useState<Stats>(EMPTY_STATS);
  useEffect(() => {
    if (!p) return;
    let alive = true;
    const load = () => void supabase.rpc("get_my_stats", { p_id: p.id, p_kode: p.kode_id }).then(({ data }) => { if (alive && data) setS({ ...EMPTY_STATS, ...(data as Partial<Stats>) }); });
    load(); window.addEventListener(EVT, load);
    return () => { alive = false; window.removeEventListener(EVT, load); };
  }, [p]);
  return s;
}

export async function awardMatch(id: string, kode: string, won: boolean) {
  const { data } = await supabase.rpc("award_match", { p_id: id, p_kode: kode, p_won: won });
  refreshStats();
  return data as { rp?: number; xp?: number; koin?: number; skipped?: boolean } | null;
}
export async function spinPusaka(p: Profile) {
  const { data, error } = await supabase.rpc("spin_pusaka", { p_id: p.id, p_kode: p.kode_id });
  if (error) throw new Error(error.message.includes("Koin") ? "Koin tidak cukup" : "Gagal memutar");
  refreshStats();
  return data as { prize: string; amount: number };
}
export async function setBingkai(p: Profile, b: string | null) {
  await supabase.rpc("set_bingkai", { p_id: p.id, p_kode: p.kode_id, p_bingkai: b as string });
  refreshStats();
}
export function prizeLabel(x: { prize: string; amount: number }) {
  if (PRIZE_CHARS.includes(x.prize as CharId)) return `Karakter ${CHARACTERS[x.prize as CharId].nama}`;
  return FRAMES[x.prize]?.nama ?? (x.prize === "koin" ? `${x.amount} Koin` : `${x.amount} XP`);
}
