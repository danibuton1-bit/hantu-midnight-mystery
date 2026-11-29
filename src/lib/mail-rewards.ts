import { supabase } from "@/integrations/supabase/client";
import type { Profile } from "./account";
import { refreshStats } from "./stats";

export const TEST_REWARD_CHARACTER = "raja_iblis";

export function canClaimMail(item: { reward_character?: string | null; claimed?: boolean }) {
  return item.reward_character === TEST_REWARD_CHARACTER && item.claimed !== true;
}

export async function claimMailReward(account: Pick<Profile, "id" | "kode_id">, announcement: string) {
  const { data, error } = await supabase.rpc("claim_mail_reward", { p_id: account.id, p_kode: account.kode_id, p_announcement: announcement });
  if (error) throw new Error(error.message);
  const result = data as { character: string; already_claimed: boolean } | null;
  if (!result || result.character !== TEST_REWARD_CHARACTER) throw new Error("Hadiah tidak tersedia.");
  refreshStats();
  return result;
}