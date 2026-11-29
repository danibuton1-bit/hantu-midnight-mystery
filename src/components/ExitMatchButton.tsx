import { useState } from "react";
import { LogOut } from "lucide-react";
import { Button } from "./ui/button";

/** In-match exit with a quick confirm, so a stray tap does not end the match. */
export function ExitMatchButton({ onExit, className = "" }: { onExit: () => void; className?: string }) {
  const [ask, setAsk] = useState(false);
  return (
    <>
      <button onClick={() => setAsk(true)} aria-label="Keluar ke lobi" className={`flex size-9 items-center justify-center rounded-full border border-border bg-card/80 ${className}`}><LogOut className="size-4" /></button>
      {ask && (
        <div className="pointer-events-auto fixed inset-0 z-[70] flex items-center justify-center bg-void/70" onClick={() => setAsk(false)}>
          <div className="game-panel w-72 rounded-xl p-4 text-center" onClick={(e) => e.stopPropagation()}>
            <div className="font-horror text-2xl text-gold">KELUAR?</div>
            <p className="mt-1 text-xs text-muted-foreground">Yakin ingin kembali ke lobi?</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Button variant="secondary" onClick={() => setAsk(false)}>Batal</Button>
              <Button onClick={() => { setAsk(false); onExit(); }}>Ke Lobi</Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
