// Top-bar diamond counter; tap opens the manual top-up form (own ID or another player's) with payment proof upload.
import { useEffect, useRef, useState } from "react";
import { Gem, ImagePlus, X } from "lucide-react";
import { useApp } from "./AppState";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { PrimeBadge } from "./PrimeBadge";
import { refreshStats, useStats } from "@/lib/stats";
import { isKodeId } from "@/lib/account";
import { myTopups, requestTopup, shrinkProof, STATUS_LABEL, TOPUP_MAX, TOPUP_MIN, type MyTopup } from "@/lib/topup";

export function DiamondTopUp() {
  const { account } = useApp();
  const stats = useStats(account);
  const [open, setOpen] = useState(false);
  if (!account) return null;
  return (
    <>
      <button onClick={() => setOpen(true)} aria-label="Top up diamond" className="flex items-center gap-1 rounded-lg border border-border bg-card/80 px-2 py-2 text-xs font-bold">
        <Gem className="size-4 text-primary" />{stats.diamond}<span className="ml-0.5 flex size-4 items-center justify-center rounded-sm bg-primary text-[11px] text-primary-foreground">+</span>
      </button>
      {open && <TopUpScreen onClose={() => setOpen(false)} />}
    </>
  );
}

function TopUpScreen({ onClose }: { onClose: () => void }) {
  const { account } = useApp();
  const stats = useStats(account);
  const [mode, setMode] = useState<"me" | "other">("me");
  const [target, setTarget] = useState("");
  const [amount, setAmount] = useState("");
  const [proof, setProof] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [list, setList] = useState<MyTopup[]>([]);
  const file = useRef<HTMLInputElement>(null);
  const seen = useRef<Record<string, string>>({});

  useEffect(() => {
    if (!account) return;
    let alive = true;
    const load = () => void myTopups(account).then((l) => {
      if (!alive) return;
      if (l.some((t) => seen.current[t.id] === "pending" && t.status !== "pending")) refreshStats();
      l.forEach((t) => { seen.current[t.id] = t.status; });
      setList(l);
    });
    load(); const iv = setInterval(load, 8000);
    return () => { alive = false; clearInterval(iv); };
  }, [account]);
  if (!account) return null;

  const n = Number(amount);
  const kode = mode === "me" ? account.kode_id : target.trim().toUpperCase();
  const valid = Number.isInteger(n) && n >= TOPUP_MIN && n <= TOPUP_MAX && !!proof && (mode === "me" || isKodeId(kode));

  async function pick(f: File | undefined) {
    if (!f) return;
    try { setProof(await shrinkProof(f)); setMsg(""); } catch (e) { setMsg(e instanceof Error ? e.message : "Gagal"); }
  }
  async function send() {
    if (!account || !valid || !proof) return;
    setBusy(true); setMsg("");
    try {
      await requestTopup(account, kode, n, proof);
      setMsg("Permintaan top up sedang masa pending. Tunggu persetujuan admin.");
      setAmount(""); setProof(null); setTarget("");
      setList(await myTopups(account));
    } catch (e) { setMsg(e instanceof Error ? e.message : "Gagal mengirim"); }
    finally { setBusy(false); }
  }

  return (
    <div className="fixed inset-0 z-[60] flex bg-void">
      <section className="flex min-w-0 flex-1 flex-col gap-3 overflow-y-auto p-4 pt-12">
        <div className="flex items-center gap-2 font-horror text-3xl text-gold"><Gem className="size-7 text-primary" />TOP UP DIAMOND</div>
        <div className="flex items-center gap-2 text-sm">Saldo: <b>{stats.diamond}</b> diamond · <PrimeBadge level={stats.prime} /> <span className="text-xs text-muted-foreground">Total top up {stats.total_topup}</span></div>
        <div className="flex gap-2">
          <Button size="sm" variant={mode === "me" ? "default" : "secondary"} onClick={() => setMode("me")}>ID Saya</Button>
          <Button size="sm" variant={mode === "other" ? "default" : "secondary"} onClick={() => setMode("other")}>ID Orang Lain</Button>
        </div>
        {mode === "me" ? <p className="text-xs text-muted-foreground">Tujuan: <b className="font-mono text-foreground">{account.kode_id}</b> ({account.nama})</p>
          : <Input value={target} onChange={(e) => setTarget(e.target.value)} placeholder="ID tujuan (6 digit)" inputMode="numeric" maxLength={8} className="max-w-xs" />}
        <Input value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))} placeholder={`Jumlah diamond (${TOPUP_MIN} - ${TOPUP_MAX})`} inputMode="numeric" className="max-w-xs" />
        <div className="flex items-center gap-3">
          <Button size="sm" variant="secondary" onClick={() => file.current?.click()}><ImagePlus /> {proof ? "Ganti bukti" : "Upload bukti pembayaran"}</Button>
          {proof && <img src={proof} alt="Bukti pembayaran" className="h-16 rounded border border-border object-cover" />}
          <input ref={file} type="file" accept="image/*" hidden onChange={(e) => void pick(e.target.files?.[0])} />
        </div>
        <Button className="max-w-xs glow-blood" disabled={!valid || busy} onClick={() => void send()}>{busy ? "Mengirim..." : "Kirim Permintaan"}</Button>
        {msg && <p className="text-sm text-gold">{msg}</p>}
      </section>
      <aside className="w-72 shrink-0 overflow-y-auto border-l border-border bg-card/70 p-3 pt-12">
        <div className="mb-2 text-xs font-bold text-primary">RIWAYAT TOP UP</div>
        {list.length === 0 && <p className="text-xs text-muted-foreground">Belum ada transaksi.</p>}
        {list.map((t) => (
          <div key={t.id} className="mb-1.5 rounded-md border border-border bg-background/60 p-2 text-xs">
            <div className="flex justify-between"><b>{t.amount} diamond</b>
              <span className={t.status === "approved" ? "text-chart-4" : t.status === "rejected" ? "text-destructive" : "text-gold"}>{STATUS_LABEL[t.status] ?? t.status}</span></div>
            <div className="text-[10px] text-muted-foreground">Untuk {t.target_nama} ({t.target_kode})</div>
          </div>
        ))}
      </aside>
      <button onClick={onClose} aria-label="Tutup" className="absolute right-2 top-2 flex size-9 items-center justify-center rounded-full border border-border bg-card"><X className="size-4" /></button>
    </div>
  );
}
