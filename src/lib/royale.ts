import { supabase } from '@/integrations/supabase/client';
import type { Profile } from './account';
import { refreshStats } from './stats';

export const BANNERS = [
  { id: 'alker', title: 'Ritual Bos Muda', subtitle: 'Alker', frame: 'bingkai-lentera' },
  { id: 'qilay', title: 'Pesona Penakluk', subtitle: 'Qilay', frame: 'bingkai-bayang' },
  { id: 'safa', title: 'Sumpah Bayang', subtitle: 'Safa', frame: 'bingkai-darah' },
] as const;
export type BannerId = (typeof BANNERS)[number]['id'];
export type RoyalePrize = { prize: string; amount: number };
export type RoyaleResult = { results: RoyalePrize[]; tokens: number; cost: number };
export const spinCost = (count: 1 | 5) => count === 1 ? 9 : 39;
export const redemptionCost = (reward: 'frame' | 'character') => reward === 'frame' ? 100 : 200;
export async function getRoyale(p: Profile): Promise<Record<BannerId, number>> {
  const { data, error } = await supabase.rpc('get_my_royale', { p_id: p.id, p_kode: p.kode_id });
  if (error) throw new Error(error.message);
  return (data as unknown as { tokens: Record<BannerId, number> }).tokens;
}
export async function spinRoyale(p: Profile, banner: BannerId, count: 1 | 5): Promise<RoyaleResult> {
  const { data, error } = await supabase.rpc('spin_royale', { p_id: p.id, p_kode: p.kode_id, p_banner: banner, p_count: count });
  if (error) throw new Error(error.message);
  refreshStats();
  return data as unknown as RoyaleResult;
}
export async function redeemRoyale(p: Profile, banner: BannerId, reward: 'frame' | 'character') {
  const { data, error } = await supabase.rpc('redeem_royale', { p_id: p.id, p_kode: p.kode_id, p_banner: banner, p_reward: reward });
  if (error) throw new Error(error.message);
  refreshStats();
  return data as unknown as RoyalePrize & { tokens: number };
}