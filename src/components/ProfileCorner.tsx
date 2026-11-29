import { useState } from "react";
import { useApp } from "./AppState";
import { PlayerAvatar, ProfileScreen } from "./ProfileScreen";
import { levelFor, rankFor } from "@/lib/rank";
import { useStats } from "@/lib/stats";
import { PrimeBadge } from "./PrimeBadge";
import { useIsAdmin } from "@/lib/admin";
import { Crown } from "lucide-react";
import { Button } from "./ui/button";

/** Lobby corner: photo + name + level. Tap opens the fullscreen profile. */
export function ProfileCorner() {
  const { account } = useApp();
  const [open, setOpen] = useState(false);
  const stats = useStats(account);
  const admin = useIsAdmin(account);
  if (!account) return null;
  const rank = rankFor(stats.rp);
  return (
    <>
      <Button variant="ghost" onClick={() => setOpen(true)} className={`flex h-auto w-full items-center justify-start gap-2 rounded-lg border bg-card/80 p-1.5 text-left ${admin ? 'admin-gold' : 'border-border'}`} aria-label="Buka profil">
        <PlayerAvatar src={account.avatar} nama={account.nama} frame={admin ? 'bingkai-sesepuh' : stats.bingkai} className="size-11 shrink-0 border-2" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1 text-sm font-bold"><span className="truncate">{account.nama}</span>{admin && <Crown className="size-4 shrink-0 text-gold" aria-label="Admin" />}<PrimeBadge level={stats.prime} /></div>
          <div className="truncate text-[10px]" style={{ color: rank.color }}>{rank.nama}</div>
          <div className="text-[10px] text-muted-foreground">Lv. {levelFor(stats.xp)} · ID {account.kode_id}</div>
        </div>
      </Button>
      {open && <ProfileScreen onClose={() => setOpen(false)} />}
    </>
  );
}
