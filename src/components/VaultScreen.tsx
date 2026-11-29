// Fullscreen "Peti Karakter": pick a character (saved to the account) and equip emotes onto the wheel slots.
import { useState } from "react";
import { X } from "lucide-react";
import { Button } from "./ui/button";
import { useApp } from "./AppState";
import { Stage3D } from "./Stage3D";
import { CharImg, EmoteIcon } from "./Art";
import { CHARACTERS, PRIZE_CHARS, isCharacterLocked, type CharId } from "@/lib/art";
import { useStats } from "@/lib/stats";
import { saveKarakter } from "@/lib/account";
import { EMOTES, emoteLabel } from "@/lib/emotes";
import { equip, getSlots, setSlots, SLOT_COUNT } from "@/lib/emote-slots";

export function VaultScreen({ onClose }: { onClose: () => void }) {
  const { account, setAccount } = useApp();
  const [tab, setTab] = useState<"kostum" | "emote">("kostum");
  const [slots, setS] = useState(getSlots);
  const [slot, setSlot] = useState(0);
  const [preview, setPreview] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState(false);
  const stats = useStats(account);
  if (!account) return null;
  const locked = (k: CharId) => isCharacterLocked(k, stats.koleksi);

  async function pickChar(k: CharId) {
    if (!account || saving || k === account.karakter_pilihan) return;
    if (locked(k)) { setMsg(k === "raja_iblis" ? "Klaim Raja Iblis gratis melalui Pesan Masuk." : `${CHARACTERS[k].nama} terkunci. Dapatkan di Putaran Pusaka.`); return; }
    const previous = account;
    setSaving(true);
    setAccount({ ...account, karakter_pilihan: k });
    try { const saved = await saveKarakter(previous, k); setAccount(saved); setMsg("Kostum dipakai."); }
    catch { setAccount(previous); setMsg("Gagal menyimpan, coba lagi."); }
    finally { setSaving(false); }
  }
  function pickEmote(id: string) {
    const next = equip(slots, slot, id); setS(next); setSlots(next); setSlot((slot + 1) % SLOT_COUNT);
    setPreview(id); setTimeout(() => setPreview(null), 2400);
  }

  return (
    <div className="fixed inset-0 z-[60] flex bg-void">
      <nav className="flex w-20 shrink-0 flex-col gap-1 border-r border-border bg-card/60 p-2 pt-12 md:w-36">
        <button onClick={() => setTab("kostum")} className={`rounded-md px-2 py-2 text-left text-xs font-bold ${tab === "kostum" ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>Kostum</button>
        <button onClick={() => setTab("emote")} className={`rounded-md px-2 py-2 text-left text-xs font-bold ${tab === "emote" ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>Roda Emote</button>
      </nav>
      <section className="relative min-w-0 flex-1">
        <div className="absolute left-3 top-2 font-horror text-2xl text-gold">PETI KARAKTER</div>
        <Stage3D className="absolute inset-0 top-8" actors={[{ key: account.id, karakter: account.karakter_pilihan, emote: preview }]} selfKey={account.id} />
        {msg && <p className="absolute bottom-2 left-1/2 -translate-x-1/2 text-xs text-gold">{msg}</p>}
      </section>
      <aside className="w-36 shrink-0 overflow-y-auto border-l border-border bg-card/70 p-2 pt-12 md:w-72 md:p-3 md:pt-12">
        {tab === "kostum" ? (
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
            {(Object.keys(CHARACTERS) as CharId[]).map((k) => (
              <Button variant="ghost" key={k} disabled={saving} onClick={() => void pickChar(k)} className={`flex h-auto flex-col items-center rounded-lg border p-2 ${account.karakter_pilihan === k ? "border-gold bg-gold/10" : "border-border"}`}>
                <CharImg id={k} className={`h-20 ${locked(k) ? "opacity-40 grayscale" : ""}`} /><span className="mt-1 text-xs font-bold">{CHARACTERS[k].nama}</span>
                {account.karakter_pilihan === k ? <span className="text-[9px] text-gold">DIPAKAI</span> : locked(k) ? <span className="text-[9px] text-muted-foreground">{k === "raja_iblis" ? "KLAIM DI PESAN MASUK" : "TERKUNCI · Pusaka"}</span> : (PRIZE_CHARS.includes(k) || k === "raja_iblis") ? <span className="text-[9px] text-primary">PAKAI</span> : null}
              </Button>
            ))}
          </div>
        ) : (
          <>
            <div className="relative mx-auto mb-3 size-44 rounded-full border-2 border-gold/60">
              {slots.map((id, i) => { const a = (i / SLOT_COUNT) * Math.PI * 2 - Math.PI / 2; return (
                <button key={i} onClick={() => setSlot(i)} aria-label={`Slot ${i + 1}`} className={`absolute flex size-12 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full ${slot === i ? "bg-primary text-primary-foreground" : "bg-muted"}`} style={{ left: 88 + Math.cos(a) * 62, top: 88 + Math.sin(a) * 62 }}>
                  <EmoteIcon id={id} className="size-4" /><span className="text-[8px] font-bold">{emoteLabel(id)}</span>
                </button>); })}
              <div className="absolute inset-[36%] flex items-center justify-center text-center text-[9px] text-muted-foreground">Slot {slot + 1}</div>
            </div>
            <p className="mb-2 text-[10px] text-muted-foreground">Pilih slot, lalu pilih emote untuk dipasang.</p>
            <div className="grid grid-cols-3 gap-1.5">
              {EMOTES.map((e) => (
                <button key={e.id} onClick={() => pickEmote(e.id)} className={`flex flex-col items-center rounded-md border p-1.5 ${slots.includes(e.id) ? "border-gold" : "border-border"}`}>
                  <EmoteIcon id={e.id} className="size-5" /><span className="text-[9px]">{e.label}</span>
                </button>
              ))}
            </div>
          </>
        )}
      </aside>
      <button onClick={onClose} aria-label="Tutup" className="absolute right-2 top-2 flex size-9 items-center justify-center rounded-full border border-border bg-card"><X className="size-4" /></button>
    </div>
  );
}
