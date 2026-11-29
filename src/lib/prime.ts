// Prime level (1..5) comes from the total diamonds ever topped up; level 5 is "V" (VIP) with a gold badge.
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

/** 0 → Prime 1; each started 1000 diamonds raises one level; capped at 5 (V). Mirrors public.prime_level. */
export const primeLevel = (total: number) => Math.min(5, 1 + Math.ceil(Math.max(0, total) / 1000));
export const primeLabel = (lvl: number) => (lvl >= 5 ? "V" : String(lvl));

const cache = new Map<string, number>();
const EVT = "hm-primes";
export const primeOf = (id: string) => cache.get(id) ?? 1;
/** Nametags starting with "V|" draw a gold V badge (lobby stage + in-game). */
export const vipName = (id: string, nama: string) => (primeOf(id) >= 5 ? `V|${nama}` : nama);

export async function loadPrimes(ids: string[]) {
  const need = ids.filter((i) => !i.startsWith("bot"));
  if (!need.length) return;
  const { data } = await supabase.rpc("prime_of", { p_ids: need });
  (data ?? []).forEach((r: { id: string; prime: number }) => cache.set(r.id, r.prime));
  window.dispatchEvent(new Event(EVT));
}

export function usePrimes(ids: string[]) {
  const key = [...ids].sort().join(",");
  const [, bump] = useState(0);
  useEffect(() => {
    const on = () => bump((n) => n + 1);
    window.addEventListener(EVT, on);
    void loadPrimes(key ? key.split(",") : []);
    return () => window.removeEventListener(EVT, on);
  }, [key]);
  return primeOf;
}
