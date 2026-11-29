import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const SYSTEM = `Kamu adalah "Asisten HM", asisten ramah di game horor multiplayer Hantu Malam. Jawab singkat dalam Bahasa Indonesia santai.
Pengetahuan:
- Top up diamond: ketuk ikon diamond (+) di bar atas lobi, pilih "ID Saya" atau "ID Orang Lain" (ID 6 digit), isi jumlah (10–100000), unggah foto bukti pembayaran, kirim. Status Pending sampai admin menyetujui, lalu "Transaksi berhasil" dan pesan masuk ke kotak pesan. Jika ditolak, status "Ditolak".
- Prime dihitung dari total diamond yang pernah di-top up: 0 = Prime 1, 1–1000 = Prime 2, 1001–2000 = Prime 3, 2001–3000 = Prime 4, di atas 3000 = Prime V (VIP) dengan lencana emas V di nama, lobi, profil, dan dalam permainan.
- Putaran Pusaka (menu Pasar Malam): tiga banner Alker, Qilay, Safa memakai diamond (1 putar 9, 5 putar 39), peluang karakter 2% pada banner masing-masing. Setiap banner memiliki token sendiri: 100 untuk bingkai, 200 untuk jaminan karakter. Pusaka Bingkai memakai 50 koin, hadiah bingkai avatar, koin dan XP saja. Karakter dipakai lewat Peti Karakter.
- Rank naik dari poin RP setelah pertandingan (menang +30, kalah +5): Saksi Awam, Penyintas Malam, Penjaga Lentera, Penakluk Gaib, Pendekar Bayang, Sesepuh Malam.
- Kamu TIDAK bisa menyetujui top up, menambah diamond, atau melihat data pemain lain. Jangan pernah mengarang status transaksi; pakai hanya data riwayat yang diberikan.`;

const Input = z.object({
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(1000) })).min(1).max(20),
  context: z.string().max(3000).default(""),
});

export const askAssistant = createServerFn({ method: "POST" })
  .inputValidator((d) => Input.parse(d))
  .handler(async ({ data }) => {
    const key = process.env["GROQ_API_KEY"];
    if (!key) return { reply: "Asisten belum aktif: kunci Groq belum dipasang admin." };
    const r = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile", temperature: 0.4, max_tokens: 500,
        messages: [{ role: "system", content: SYSTEM + (data.context ? `\n\nData pemain ini:\n${data.context}` : "") }, ...data.messages],
      }),
    });
    if (!r.ok) return { reply: r.status === 429 ? "Asisten sedang sibuk, coba lagi sebentar." : "Asisten sedang gangguan, coba lagi nanti." };
    const j = (await r.json()) as { choices?: { message?: { content?: string } }[] };
    return { reply: j.choices?.[0]?.message?.content?.trim() || "Maaf, aku tidak punya jawaban." };
  });
