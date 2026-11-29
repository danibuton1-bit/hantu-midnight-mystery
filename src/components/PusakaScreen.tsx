import { useEffect, useRef, useState } from 'react';
import { Coins, Diamond, Gem, Gift, Sparkles, Ticket, X } from 'lucide-react';
import { useApp } from './AppState';
import { Button } from './ui/button';
import { CharImg } from './Art';
import { Stage3D } from './Stage3D';
import { FRAMES, prizeLabel, SPIN_COST, spinPusaka, useStats } from '@/lib/stats';
import { BANNERS, getRoyale, redeemRoyale, redemptionCost, spinCost, spinRoyale, type BannerId, type RoyalePrize } from '@/lib/royale';
import { rewardSound, spinSound, spinTick } from '@/lib/royale-audio';

const TOKEN_NODES = [1, 2, 3, 5, 10];
const COIN_NODES = ['bingkai-sesepuh', 'bingkai-bayang', 'bingkai-lentera', 'bingkai-darah', 'xp', 'koin'];

export function PusakaScreen({ onClose }: { onClose: () => void }) {
  const { account } = useApp();
  const stats = useStats(account);
  const [tab, setTab] = useState<BannerId | 'coin'>('alker');
  const [tokens, setTokens] = useState<Record<BannerId, number>>({ alker: 0, qilay: 0, safa: 0 });
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [active, setActive] = useState(-1);
  const [message, setMessage] = useState('');
  const [results, setResults] = useState<RoyalePrize[] | null>(null);
  const [exchange, setExchange] = useState(false);
  const alive = useRef(true);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stopAudio = useRef<(() => void) | null>(null);
  const lock = useRef(false);
  useEffect(() => {
    alive.current = true;
    if (account) void getRoyale(account).then(t => { if (alive.current) { setTokens(t); setLoaded(true); } }).catch(() => { if (alive.current) setMessage('Token belum dapat dimuat. Buka kembali Putaran Pusaka.'); });
    return () => { alive.current = false; if (timer.current) clearTimeout(timer.current); stopAudio.current?.(); };
  }, [account]);
  if (!account) return null;
  const banner = BANNERS.find(b => b.id === tab) ?? BANNERS[0];
  const coin = tab === 'coin';
  const grand = results ? BANNERS.find(b => results.some(r => r.prize === b.id)) : undefined;
  const tokenCount = tokens[banner.id];
  const wait = (ms: number) => new Promise<void>(resolve => { timer.current = setTimeout(resolve, ms); });

  async function spin(count: 1 | 5) {
    if (!account || lock.current) return;
    lock.current = true; setBusy(true); setMessage(''); setResults(null); setActive(-1); spinSound();
    try {
      const r = coin ? { results: [await spinPusaka(account)] } : await spinRoyale(account, banner.id, count);
      if (!alive.current) return;
      const last = r.results.at(-1);
      const target = coin ? Math.max(0, COIN_NODES.indexOf(last?.prize ?? '')) : last?.prize === banner.id ? 0 : Math.max(1, TOKEN_NODES.indexOf(last?.amount ?? 1) + 1);
      const steps = 24 + target;
      for (let i = 0; i <= steps; i++) {
        if (!alive.current) return;
        setActive(i % 6); spinTick(i); await wait(35 + Math.pow(i / steps, 3) * 150);
      }
      if (!alive.current) return;
      if ('tokens' in r && typeof r.tokens === 'number') setTokens(t => ({ ...t, [banner.id]: r.tokens }));
      setResults(r.results); stopAudio.current = rewardSound(r.results.some(p => p.prize === banner.id));
    } catch (e) { if (alive.current) setMessage(e instanceof Error ? e.message : 'Putaran gagal.'); }
    finally { lock.current = false; if (alive.current) setBusy(false); }
  }
  async function redeem(reward: 'frame' | 'character') {
    if (!account || lock.current) return;
    lock.current = true; setBusy(true); setMessage('');
    try {
      const r = await redeemRoyale(account, banner.id, reward);
      if (!alive.current) return;
      setTokens(t => ({ ...t, [banner.id]: r.tokens })); setExchange(false); setResults([r]); stopAudio.current = rewardSound(reward === 'character');
    } catch (e) { if (alive.current) setMessage(e instanceof Error ? e.message : 'Penukaran gagal.'); }
    finally { lock.current = false; if (alive.current) setBusy(false); }
  }
  function dismiss() { stopAudio.current?.(); setResults(null); }

  return (
    <div className="royale-screen fixed inset-0 z-[60] flex flex-col bg-void text-foreground" role="dialog" aria-label="Putaran Pusaka" aria-modal="true">
      <header className="flex h-12 shrink-0 items-center gap-3 border-b border-gold/30 px-3">
        <Sparkles className="size-5 text-gold" /><h1 className="font-horror text-xl text-gold">PUTARAN PUSAKA</h1>
        <div className="ml-auto flex items-center gap-3 text-xs"><span className="flex items-center gap-1"><Diamond className="size-4 text-chart-4" />{stats.diamond}</span><span className="flex items-center gap-1"><Coins className="size-4 text-gold" />{stats.koin}</span></div>
        <Button variant="ghost" size="icon" disabled={busy} onClick={onClose} aria-label="Tutup Putaran Pusaka"><X /></Button>
      </header>
      <div className="royale-layout min-h-0 flex-1">
        <nav className="royale-tabs border-r border-border p-2" aria-label="Banner hadiah">
          {BANNERS.map(b => <Button key={b.id} variant="ghost" disabled={busy} onClick={() => { setTab(b.id); setMessage(''); setActive(-1); setExchange(false); }} aria-pressed={tab === b.id} className={`royale-tab ${tab === b.id ? 'royale-tab-selected' : ''}`}>
            <CharImg id={b.id} className="h-14 w-10 shrink-0" /><span className="min-w-0 text-left"><span className="block text-xs font-bold">{b.subtitle}</span><span className="block text-[10px] text-muted-foreground">{b.title}</span></span>
          </Button>)}
          <Button variant="ghost" disabled={busy} onClick={() => { setTab('coin'); setMessage(''); setActive(-1); setExchange(false); }} aria-pressed={coin} className={`royale-tab ${coin ? 'royale-tab-selected' : ''}`}><Coins className="size-6 shrink-0 text-gold" /><span className="text-left text-xs">Pusaka Bingkai<span className="block text-[10px] text-muted-foreground">Putaran Koin</span></span></Button>
        </nav>
        <main className="royale-main relative flex min-h-0 min-w-0 flex-col items-center">
          <div className="mt-2 text-center"><h2 className="font-horror text-xl text-gold">{coin ? 'PUSAKA BINGKAI' : banner.title.toUpperCase()}</h2><span className="text-[10px] text-muted-foreground">{coin ? 'Bingkai · XP · Koin' : 'Peluang karakter 2% · Token ×1 / ×2 / ×3 / ×5 / ×10'}</span></div>
          <div className="royale-ring">
            <div className={`royale-center ${!coin && active === 0 ? 'royale-active' : ''}`}>
              {!coin ? <Stage3D className="absolute inset-0" actors={[{ key: banner.id, karakter: banner.id }]} selfKey={banner.id} /> : <Gift className="size-14 text-gold" />}
              <span className="royale-center-label">{coin ? 'BINGKAI PUSAKA' : `${banner.subtitle.toUpperCase()} · HADIAH UTAMA`}</span>
            </div>
            {(coin ? COIN_NODES : TOKEN_NODES).map((node, i) => <div key={node} className={`royale-node node-${coin ? i : i + 1} ${active === (coin ? i : i + 1) ? 'royale-active' : ''}`}>
              {coin ? <><Gift className="size-5 text-gold" /><span>{FRAMES[String(node)]?.nama ?? (node === 'xp' ? '150 XP' : '20 Koin')}</span></> : <><Ticket className="size-5 text-gold" /><span>×{node}</span></>}
            </div>)}
          </div>
          <div className="mt-auto flex shrink-0 gap-2 pb-2">
            <Button className="btn-game min-w-28" disabled={busy || !loaded || (coin ? stats.koin < SPIN_COST : stats.diamond < spinCost(1))} onClick={() => void spin(1)}>{busy ? 'MEMUTAR…' : '1 PUTAR'} {coin ? <Coins className="size-4" /> : <Diamond className="size-4" />}{coin ? SPIN_COST : spinCost(1)}</Button>
            {!coin && <Button className="btn-game min-w-28" disabled={busy || !loaded || stats.diamond < spinCost(5)} onClick={() => void spin(5)}>5 PUTAR <Diamond className="size-4" />{spinCost(5)}</Button>}
          </div>
          <div role="status" className="min-h-5 px-2 pb-1 text-center text-[10px] text-gold">{message || (busy ? 'Ritual sedang berlangsung…' : '')}</div>
        </main>
        <aside className="royale-details flex min-h-0 flex-col gap-3 border-l border-border p-3">
          <span className="text-[10px] text-muted-foreground">{coin ? 'KOLEKSI BINGKAI' : 'HADIAH LEGENDARIS'}</span>
          <h3 className="font-horror text-2xl text-gold">{coin ? 'Bingkai Profil' : banner.subtitle}</h3>
          {!coin && <CharImg id={banner.id} className="mx-auto h-28 w-24" />}
          {coin ? <div className="space-y-2">{Object.entries(FRAMES).map(([id, f]) => <div key={id} className="flex items-center gap-2 text-xs"><Gift className="size-4 text-gold" />{f.nama}{stats.koleksi.includes(id) && <span className="ml-auto text-chart-4">✓</span>}</div>)}</div> : <>
            <div className="flex items-center gap-2 text-sm text-gold"><Ticket className="size-5" /><span>{loaded ? tokenCount : '…'} token {banner.subtitle}</span></div>
            <progress className="royale-progress w-full" max={200} value={Math.min(tokenCount, 200)} aria-label="Token menuju karakter" />
            <span className="text-[10px] text-muted-foreground">{stats.koleksi.includes(banner.id) ? 'Karakter telah dimiliki' : `${Math.max(0, 200 - tokenCount)} token menuju karakter`}</span>
            <Button variant="outline" disabled={busy || !loaded} onClick={() => setExchange(true)}><Ticket className="size-4" />TUKAR TOKEN</Button>
            <span className="text-[10px] text-muted-foreground">Bingkai 100 · Karakter 200</span>
          </>}
        </aside>
      </div>
      {exchange && <div className="royale-overlay" role="dialog" aria-label="Tukar token"><div className="royale-modal">
        <h2 className="font-horror text-2xl text-gold">TUKAR TOKEN {banner.subtitle.toUpperCase()}</h2><p className="text-sm">Saldo: {tokenCount} token</p>
        {(['frame', 'character'] as const).map(reward => { const owned = stats.koleksi.includes(reward === 'character' ? banner.id : banner.frame); return <Button key={reward} variant="outline" disabled={busy || owned || tokenCount < redemptionCost(reward)} onClick={() => void redeem(reward)}><Gift className="size-4" />{reward === 'character' ? banner.subtitle : FRAMES[banner.frame]?.nama} · {redemptionCost(reward)} token{owned ? ' · Dimiliki' : ''}</Button>; })}
        {message && <p role="alert" className="text-xs text-gold">{message}</p>}<Button variant="ghost" disabled={busy} onClick={() => setExchange(false)}>Kembali</Button>
      </div></div>}
      {results && <div className={`royale-overlay ${grand ? 'royale-celebration' : ''}`} role="dialog" aria-label={grand ? 'Selamat hadiah utama' : 'Hasil putaran'}>
        {grand && <div className="royale-rays" aria-hidden="true" />}
        <div className="relative z-10 flex max-h-full w-full max-w-xl flex-col items-center gap-2 overflow-y-auto px-5 py-3">
          <Sparkles className="size-7 text-gold" /><h2 className="font-horror text-4xl text-gold">SELAMAT!</h2>
          {grand && <><span className="text-xs text-gold">PUSAKA LEGENDARIS · HADIAH UTAMA</span><Stage3D className="h-40 w-64 shrink-0" actors={[{ key: grand.id, karakter: grand.id, emote: 'victory' }]} selfKey={grand.id} /><span className="font-horror text-2xl">{grand.subtitle}</span></>}
          <div className="flex flex-wrap justify-center gap-2">{results.map((r, i) => <div key={i} className="rounded-md border border-gold/40 bg-card px-3 py-2 text-center text-xs text-gold">{r.prize === 'token' ? <><Ticket className="mx-auto mb-1 size-5" />{banner.subtitle} token ×{r.amount}</> : prizeLabel(r)}</div>)}</div>
          <Button className="btn-game mt-2 min-w-32" onClick={dismiss}>{grand ? 'KLAIM' : 'LANJUT'}</Button>
        </div>
      </div>}
    </div>
  );
}