import { Check, ChevronRight, CreditCard, Lock } from "lucide-react";
import { cardBrand, formatCardNumber, formatExpiryInput, onlyDigits, type CardBrand, type SavedCard } from "@/lib/trial-operations";

// Display-only marks styled with approximate brand colours; no official artwork is bundled.
const OPERATOR_MARKS: Record<string, { text: string; dark?: boolean }> = {
  mpesa: { text: "M-PESA" }, airtel: { text: "airtel" }, orange: { text: "orange" }, afrimoney: { text: "afri" },
  mtn: { text: "MTN", dark: true }, moov: { text: "moov" }, wave: { text: "wave" }, telecel: { text: "telecel" },
  mixx: { text: "mixx", dark: true }, telebirr: { text: "telebirr" }, emola: { text: "e-Mola" }, mkesh: { text: "mKesh" },
};

export function OperatorBadge({ id, size = "md" }: { id: string; size?: "md" | "lg" }) {
  const mark = OPERATOR_MARKS[id] ?? { text: id.slice(0, 4) };
  const box = size === "lg" ? "h-10 w-14 text-[0.62rem]" : "h-8 w-11 text-[0.52rem]";
  return <span aria-hidden className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[0.45rem] font-black uppercase tracking-tight ${box}`}
    style={{ backgroundImage: `var(--op-shine), var(--op-${id}, var(--gradient-magnetide))`, boxShadow: "var(--op-shadow)", color: mark.dark ? "var(--op-ink-dark)" : "var(--op-ink-light)" }}>
    <span className="relative px-0.5 leading-none [text-shadow:0_1px_1px_color-mix(in_oklab,black_25%,transparent)]">{mark.text}</span>
  </span>;
}

export function OperatorRow({ id, label, selected, onClick }: { id: string; label: string; selected?: boolean; onClick?: () => void }) {
  return <button type="button" onClick={onClick}
    className={`press grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border px-3 py-2.5 text-left transition-colors ${selected ? "border-brand-blue bg-brand-blue/10" : "border-border bg-card hover:bg-muted/50"}`}>
    <OperatorBadge id={id} />
    <span className="min-w-0 truncate text-sm font-semibold text-foreground">{label}</span>
    {selected ? <Check className="size-4 text-brand-blue" /> : <ChevronRight className="size-4 text-muted-foreground" />}
  </button>;
}

export function BrandMark({ brand }: { brand: CardBrand }) {
  if (brand === "Visa") return <span className="text-[0.8rem] font-black italic tracking-tight text-brand-blue">VISA</span>;
  if (brand === "Mastercard") return <span aria-label="Mastercard" className="flex items-center"><span className="size-4 rounded-full bg-brand-red" /><span className="-ml-1.5 size-4 rounded-full bg-brand-gold/90" /></span>;
  return <CreditCard className="size-4 text-muted-foreground" />;
}

export function SavedCardTile({ card, selected, onClick }: { card: SavedCard; selected: boolean; onClick: () => void }) {
  return <button type="button" onClick={onClick}
    className={`press grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border px-3 py-2.5 text-left ${selected ? "border-brand-blue bg-brand-blue/10" : "border-border bg-card"}`}>
    <span className="flex h-8 w-11 items-center justify-center rounded-md border border-border bg-background"><BrandMark brand={card.brand} /></span>
    <span className="min-w-0"><span className="block truncate text-sm font-semibold text-foreground">{card.brand} •••• {card.last4}</span><span className="block truncate text-[0.7rem] text-muted-foreground">{card.holder} · {card.expiry}</span></span>
    {selected && <Check className="size-4 text-brand-blue" />}
  </button>;
}

const cell = "w-full bg-transparent px-3.5 py-3 text-sm text-foreground outline-hidden placeholder:text-muted-foreground/70 focus:bg-brand-blue/5";

export function CardEntry({ number, expiry, cvv, holder, onNumber, onExpiry, onCvv, onHolder }: {
  number: string; expiry: string; cvv: string; holder: string;
  onNumber: (v: string) => void; onExpiry: (v: string) => void; onCvv: (v: string) => void; onHolder: (v: string) => void;
}) {
  const brand = cardBrand(number);
  const digits = onlyDigits(number);
  const shown = (digits + "•".repeat(Math.max(0, 16 - digits.length))).slice(0, Math.max(16, digits.length)).replace(/(.{4})(?=.)/g, "$1 ");
  return <div className="space-y-3">
    <div className="premium-blue-surface relative aspect-[1.7] w-full overflow-hidden rounded-2xl p-4 text-[color:var(--photo-foreground)] shadow-lg">
      <div className="flex items-start justify-between"><span className="h-6 w-8 rounded-md bg-brand-gold/80" /><span className="rounded-md bg-background/90 px-2 py-1"><BrandMark brand={brand} /></span></div>
      <p className="mt-6 font-mono text-[1.05rem] tracking-[0.14em] tabular-nums">{shown}</p>
      <div className="mt-3 flex items-end justify-between gap-3 text-[0.62rem] uppercase opacity-90">
        <span className="min-w-0"><span className="block opacity-70">Titulaire</span><span className="block truncate text-xs font-semibold">{holder.trim() || "NOM PRÉNOM"}</span></span>
        <span className="shrink-0 text-right"><span className="block opacity-70">Expire</span><span className="block text-xs font-semibold">{expiry || "MM/AA"}</span></span>
      </div>
    </div>
    <div className="overflow-hidden rounded-2xl border border-border bg-card">
      <label className="relative block border-b border-border"><span className="sr-only">Numéro de carte</span>
        <input aria-label="Numéro de carte" inputMode="numeric" autoComplete="off" placeholder="1234 1234 1234 1234" className={`${cell} pr-14 font-mono tracking-wide`} value={number} onChange={(e) => onNumber(formatCardNumber(e.target.value))} />
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2"><BrandMark brand={brand} /></span>
      </label>
      <div className="grid grid-cols-2">
        <input aria-label="Date d’expiration" inputMode="numeric" autoComplete="off" placeholder="MM / AA" maxLength={5} className={`${cell} border-r border-border`} value={expiry} onChange={(e) => onExpiry(formatExpiryInput(e.target.value))} />
        <label className="relative block"><span className="sr-only">CVV</span>
          <input aria-label="CVV" type="password" inputMode="numeric" autoComplete="off" placeholder="CVV" maxLength={4} className={`${cell} pr-9`} value={cvv} onChange={(e) => onCvv(onlyDigits(e.target.value).slice(0, 4))} />
          <Lock className="pointer-events-none absolute right-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
        </label>
      </div>
      <input aria-label="Titulaire de la carte" autoComplete="off" placeholder="Nom du titulaire" className={`${cell} border-t border-border`} value={holder} onChange={(e) => onHolder(e.target.value)} />
    </div>
  </div>;
}
