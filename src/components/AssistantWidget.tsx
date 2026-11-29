import { useEffect, useRef, useState } from "react";
import { Bot, Send, X } from "lucide-react";
import { askAssistant } from "@/lib/assistant.functions";
import { loadAccount } from "@/lib/account";
import { myTopups, STATUS_LABEL } from "@/lib/topup";

type Msg = { role: "user" | "assistant"; content: string };
const QUICK = ["Cara top up diamond?", "Apa keuntungan Prime V?", "Status top up saya?"];

export function AssistantWidget() {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([{ role: "assistant", content: "Halo! Aku Asisten HM. Tanya soal top up, Prime, atau Putaran Pusaka ya." }]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, busy]);

  async function send(q: string) {
    q = q.trim(); if (!q || busy) return;
    const next = [...msgs, { role: "user" as const, content: q }];
    setMsgs(next); setText(""); setBusy(true);
    try {
      let context = "";
      const p = loadAccount();
      if (p) {
        context = `Nama: ${p.username}, ID: ${p.kode_id}.`;
        try {
          const t = await myTopups(p);
          context += t.length ? "\nRiwayat top up terbaru:\n" + t.slice(0, 8).map((x) => `- ${new Date(x.created_at).toLocaleString("id-ID")}: ${x.amount} diamond ke ${x.target_nama} (${x.target_kode}) — ${STATUS_LABEL[x.status] ?? x.status}`).join("\n") : "\nBelum ada riwayat top up.";
        } catch { /* ignore */ }
      }
      const { reply } = await askAssistant({ data: { messages: next.slice(1).slice(-12), context } });
      setMsgs((m) => [...m, { role: "assistant", content: reply }]);
    } catch {
      setMsgs((m) => [...m, { role: "assistant", content: "Koneksi gagal, coba lagi." }]);
    } finally { setBusy(false); }
  }

  if (!open) return (
    <button aria-label="Asisten HM" onClick={() => setOpen(true)} className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border border-primary/60 bg-card/80 text-primary shadow-lg backdrop-blur">
      <Bot className="h-5 w-5" />
    </button>
  );
  return (
    <div className="pointer-events-auto fixed bottom-3 right-3 z-50 flex h-[70vh] max-h-[480px] w-[min(92vw,340px)] flex-col overflow-hidden rounded-xl border border-primary/50 bg-card/95 shadow-2xl backdrop-blur">
      <div className="flex items-center gap-2 border-b border-border px-3 py-2">
        <Bot className="h-4 w-4 text-primary" /><b className="flex-1 text-sm">Asisten HM</b>
        <button aria-label="Tutup" onClick={() => setOpen(false)}><X className="h-4 w-4" /></button>
      </div>
      <div className="flex-1 space-y-2 overflow-y-auto p-3 text-sm">
        {msgs.map((m, i) => (
          <div key={i} className={`max-w-[85%] whitespace-pre-wrap rounded-lg px-3 py-2 ${m.role === "user" ? "ml-auto bg-primary text-primary-foreground" : "bg-muted text-foreground"}`}>{m.content}</div>
        ))}
        {busy && <div className="w-fit rounded-lg bg-muted px-3 py-2 text-muted-foreground animate-pulse">mengetik…</div>}
        <div ref={end} />
      </div>
      <div className="flex flex-wrap gap-1 px-3 pb-2">
        {QUICK.map((q) => <button key={q} disabled={busy} onClick={() => send(q)} className="rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground hover:text-foreground">{q}</button>)}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); void send(text); }} className="flex gap-2 border-t border-border p-2">
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} placeholder="Tulis pertanyaan…" className="flex-1 rounded-md border border-border bg-background px-2 py-1 text-sm" />
        <button aria-label="Kirim" disabled={busy || !text.trim()} className="rounded-md bg-primary px-3 text-primary-foreground disabled:opacity-50"><Send className="h-4 w-4" /></button>
      </form>
    </div>
  );
}
