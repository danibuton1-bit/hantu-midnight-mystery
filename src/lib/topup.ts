// Manual diamond top up: player sends amount + payment proof, admin approves, diamonds and Prime update server-side.
import { supabase } from "@/integrations/supabase/client";
import type { Profile } from "./account";

export type MyTopup = { id: string; amount: number; status: string; created_at: string; target_nama: string; target_kode: string };
export type AdminTopup = MyTopup & { proof: string; requester_nama: string; requester_kode: string };
export const TOPUP_MIN = 10, TOPUP_MAX = 100000;

/** Shrinks a payment screenshot to a JPEG data URL small enough to store with the request. */
export function shrinkProof(file: File, max = 900): Promise<string> {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file); const i = new Image();
    i.onload = () => {
      const k = Math.min(1, max / Math.max(i.width, i.height));
      const c = document.createElement("canvas"); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k);
      c.getContext("2d")!.drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      res(c.toDataURL("image/jpeg", 0.7));
    };
    i.onerror = () => { URL.revokeObjectURL(url); rej(new Error("Gambar tidak bisa dibaca")); };
    i.src = url;
  });
}

export async function requestTopup(p: Profile, targetKode: string, amount: number, proof: string) {
  const { error } = await supabase.rpc("request_topup", { p_id: p.id, p_kode: p.kode_id, p_target_kode: targetKode, p_amount: amount, p_proof: proof });
  if (error) throw new Error(error.message);
}
export async function myTopups(p: Profile): Promise<MyTopup[]> {
  const { data } = await supabase.rpc("my_topups", { p_id: p.id, p_kode: p.kode_id });
  return (data ?? []) as MyTopup[];
}
export async function adminTopups(p: Profile): Promise<AdminTopup[]> {
  const { data, error } = await supabase.rpc("admin_list_topups", { p_id: p.id, p_kode: p.kode_id });
  if (error) throw new Error(error.message);
  return (data ?? []) as AdminTopup[];
}
export async function decideTopup(p: Profile, id: string, approve: boolean) {
  const { error } = await supabase.rpc("admin_decide_topup", { p_id: p.id, p_kode: p.kode_id, p_request: id, p_approve: approve });
  if (error) throw new Error(error.message);
}
export const STATUS_LABEL: Record<string, string> = { pending: "Pending", approved: "Transaksi berhasil", rejected: "Ditolak" };
