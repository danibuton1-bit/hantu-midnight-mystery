// Admin: review manual diamond top-ups with their payment proof and approve or reject.
import { useCallback, useEffect, useState } from "react";
import { Gem } from "lucide-react";
import { Button } from "./ui/button";
import type { Profile } from "@/lib/account";
import { adminTopups, decideTopup, STATUS_LABEL, type AdminTopup } from "@/lib/topup";

export function TopupManager({ account }: { account: Profile }) {
  const [list, setList] = useState<AdminTopup[]>([]);
  const [zoom, setZoom] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const load = useCallback(() => void adminTopups(account).then(setList).catch((e: Error) => setErr(e.message)), [account]);
  useEffect(() => { load(); const iv = setInterval(load, 10000); return () => clearInterval(iv); }, [load]);
  async function decide(id: string, ok: boolean) {
    setBusy(id); setErr("");
    try { await decideTopup(account, id, ok); load(); } catch (e) { setErr(e instanceof Error ? e.message : "Gagal"); }
    finally { setBusy(null); }
  }
  const pending = list.filter((t) => t.status === "pending").length;
  return (
    <section className="space-y-3 rounded-xl border border-border bg-card/60 p-4">
      <h2 className="flex items-center gap-2 text-sm font-bold text-primary"><Gem className="size-4" />PERMINTAAN TOP UP ({pending} pending)</h2>
      {err && <p className="text-xs text-destructive">{err}</p>}
      {list.length === 0 && <p className="text-sm text-muted-foreground">Belum ada permintaan.</p>}
      {list.map((t) => (
        <div key={t.id} className="flex gap-3 rounded-lg border border-border bg-background/60 p-2">
          <button onClick={() => setZoom(t.proof)} aria-label="Lihat bukti"><img src={t.proof} alt="Bukti" className="size-16 rounded object-cover" /></button>
          <div className="min-w-0 flex-1 text-xs">
            <div className="font-bold">{t.amount} diamond <span className="font-normal text-muted-foreground">· {new Date(t.created_at).toLocaleString("id-ID")}</span></div>
            <div>Dari: {t.requester_nama} ({t.requester_kode})</div>
            <div>Untuk: {t.target_nama} ({t.target_kode})</div>
            {t.status === "pending" ? (
              <div className="mt-1 flex gap-2">
                <Button size="sm" disabled={busy === t.id} onClick={() => void decide(t.id, true)}>Setujui</Button>
                <Button size="sm" variant="destructive" disabled={busy === t.id} onClick={() => void decide(t.id, false)}>Tolak</Button>
              </div>
            ) : <div className={t.status === "approved" ? "text-chart-4" : "text-destructive"}>{STATUS_LABEL[t.status]}</div>}
          </div>
        </div>
      ))}
      {zoom && <button className="fixed inset-0 z-[70] flex items-center justify-center bg-void/90 p-4" onClick={() => setZoom(null)} aria-label="Tutup"><img src={zoom} alt="Bukti pembayaran" className="max-h-full max-w-full rounded" /></button>}
    </section>
  );
}
