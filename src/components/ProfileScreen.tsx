// Fullscreen player profile: left tabs, center 3D showcase (drag to spin), right player card with photo upload, 6-digit ID, rank and a small ID-card download.
import { useEffect, useRef, useState } from "react";
import { Camera, Copy, Crown, Download, X } from "lucide-react";
import { useApp } from "./AppState";
import { Stage3D } from "./Stage3D";
import { renderIdCard } from "@/lib/idcard";
import { useIsAdmin } from "@/lib/admin";
import { CHARACTERS } from "@/lib/art";
import { formatTanggal, saveAvatar, shrinkPhoto } from "@/lib/account";
import { levelFor, rankFor, XP_PER_LEVEL } from "@/lib/rank";
import { getSlots } from "@/lib/emote-slots";
import { emoteLabel } from "@/lib/emotes";
import { FRAMES, setBingkai, useStats } from "@/lib/stats";
import { PrimeBadge } from "./PrimeBadge";
import { primeLabel } from "@/lib/prime";

const TABS = ["Ikhtisar", "Rekam Jejak", "Koleksi", "Skor Nyali"] as const;

export function PlayerAvatar({ src, nama, className = "", frame }: { src?: string | null | undefined; nama: string; className?: string; frame?: string | null | undefined }) {
  const st = frame && FRAMES[frame] ? { borderColor: FRAMES[frame].color, boxShadow: `0 0 10px ${FRAMES[frame].color}` } : undefined;
  return src ? <img src={src} alt={nama} style={st} className={`rounded-full object-cover ${className}`} />
    : <div style={st} className={`flex items-center justify-center rounded-full bg-muted font-horror text-gold ${className}`}>{nama.slice(0, 1).toUpperCase()}</div>;
}

export function ProfileScreen({ onClose }: { onClose: () => void }) {
  const { account, setAccount } = useApp();
  const admin = useIsAdmin(account);
  const stats = useStats(account);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Ikhtisar");
  const [card, setCard] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const file = useRef<HTMLInputElement>(null);
  useEffect(() => { if (account) void renderIdCard(account, admin === true).then(setCard); }, [account, admin]);
  if (!account) return null;
  const { xp, rp, koin, matches, wins, koleksi, bingkai } = stats;
  const rank = rankFor(rp), lvl = levelFor(xp);

  async function pick(f: File | undefined) {
    if (!f || !account) return;
    setMsg("Mengunggah...");
    try { const d = await shrinkPhoto(f); await saveAvatar(account, d); setAccount({ ...account, avatar: d }); setMsg("Foto tersimpan."); }
    catch (e) { setMsg(e instanceof Error ? e.message : "Gagal"); }
  }

  return (
    <div className="fixed inset-0 z-[60] flex bg-void text-foreground">
      <nav className="flex w-36 shrink-0 flex-col gap-1 border-r border-border bg-card/60 p-2 pt-12">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`rounded-md px-2 py-2 text-left text-xs font-bold ${tab === t ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"}`}>{t}</button>
        ))}
      </nav>
      <section className="relative min-w-0 flex-1">
        <div className="absolute left-3 top-2 font-horror text-2xl text-gold">PROFIL</div>
        <Stage3D className="absolute inset-0 top-8" actors={[{ key: account.id, karakter: account.karakter_pilihan, nama: stats.prime >= 5 ? `V|${account.nama}` : account.nama }]} selfKey={account.id} />
        <div className="game-panel absolute bottom-2 left-2 max-w-[60%] rounded-lg p-2 text-[11px]">
          {tab === "Ikhtisar" && <><div>Karakter: <b>{CHARACTERS[account.karakter_pilihan].nama}</b></div><div>Bergabung: {formatTanggal(account.created_at.slice(0, 10))}</div></>}
          {tab === "Rekam Jejak" && <><div>Total match: {matches} · Menang: {wins}</div><div>Win rate: {matches ? Math.round((wins / matches) * 100) : 0}% · Koin: {koin}</div></>}
          {tab === "Koleksi" && <><div>Kostum: <b>{CHARACTERS[account.karakter_pilihan].nama}</b></div><div>Roda emote: {getSlots().map(emoteLabel).join(", ")}</div>
            <div className="mt-1 flex flex-wrap gap-1">{koleksi.length === 0 ? <span className="text-muted-foreground">Bingkai: belum punya (dapatkan di Putaran Pusaka)</span> : koleksi.filter((k) => FRAMES[k]).map((k) => (
              <button key={k} onClick={() => void setBingkai(account, bingkai === k ? null : k)} className="rounded border px-1.5 py-0.5" style={{ borderColor: FRAMES[k]?.color, color: FRAMES[k]?.color }}>{FRAMES[k]?.nama}{bingkai === k ? " ✓" : ""}</button>))}</div></>}
          {tab === "Skor Nyali" && <><div className="font-bold text-chart-4">100 / 100 — Sportif</div><div className="text-muted-foreground">Turun bila sering keluar di tengah pertandingan.</div></>}
        </div>
      </section>
      <aside className={`flex w-64 shrink-0 flex-col gap-2 border-l bg-card/70 p-3 pt-12 ${admin ? 'admin-gold' : 'border-border'}`}>
        <div className="relative mx-auto">
          <PlayerAvatar src={account.avatar} nama={account.nama} frame={admin ? 'bingkai-sesepuh' : bingkai} className="size-20 border-2" />
          <button onClick={() => file.current?.click()} aria-label="Ganti foto" className="absolute -bottom-1 -right-1 flex size-7 items-center justify-center rounded-full bg-primary text-primary-foreground"><Camera className="size-3.5" /></button>
          <input ref={file} type="file" accept="image/*" hidden onChange={(e) => void pick(e.target.files?.[0])} />
        </div>
        {msg && <p className="text-center text-[10px] text-muted-foreground">{msg}</p>}
        <div className="flex items-center justify-center gap-1 font-bold">{account.nama}{admin && <Crown className="size-4 text-gold" />}<PrimeBadge level={stats.prime} /></div>
        {admin && <div className="text-center text-xs font-bold text-gold">ADMIN · PENJAGA MALAM</div>}
        <div className="text-center text-[10px] text-muted-foreground">Prime {primeLabel(stats.prime)} · {stats.diamond} diamond</div>
        <button onClick={() => { void navigator.clipboard?.writeText(account.kode_id); setMsg("ID disalin."); }} className="mx-auto flex items-center gap-1 text-xs text-muted-foreground">ID: <span className="font-mono tracking-widest text-foreground">{account.kode_id}</span><Copy className="size-3" /></button>
        <div className="rounded-md border p-2 text-center text-xs" style={{ borderColor: rank.color }}><div className="font-horror text-lg" style={{ color: rank.color }}>{rank.nama}</div><div className="text-muted-foreground">{rp} RP</div></div>
        <div className="text-xs">Level {lvl}<div className="mt-1 h-1.5 overflow-hidden rounded bg-muted"><div className="h-full bg-gold" style={{ width: `${((xp % XP_PER_LEVEL) / XP_PER_LEVEL) * 100}%` }} /></div></div>
        <div className="mt-auto flex justify-end">
          {card && <a href={card} download={`ID-CARD-${account.kode_id}.png`} aria-label="Download ID Card" title="Download ID Card" className="flex size-8 items-center justify-center rounded-md border border-border bg-muted"><Download className="size-4" /></a>}
        </div>
      </aside>
      <button onClick={onClose} aria-label="Tutup" className="absolute right-2 top-2 flex size-9 items-center justify-center rounded-full border border-border bg-card"><X className="size-4" /></button>
    </div>
  );
}
