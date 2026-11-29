import { primeLabel } from "@/lib/prime";

/** Prime badge; level 5 is a gold "V". */
export function PrimeBadge({ level, className = "" }: { level: number; className?: string }) {
  const v = level >= 5;
  return (
    <span title={`Prime ${primeLabel(level)}`} className={`inline-flex items-center justify-center rounded-sm px-1 text-[9px] font-black leading-4 ${v ? "bg-gold text-void shadow-[0_0_8px_var(--gold)]" : "border border-gold/50 text-gold"} ${className}`}>
      {v ? "V" : `P${level}`}
    </span>
  );
}
