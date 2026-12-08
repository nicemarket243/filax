import { formatMoney, type Currency } from "@/lib/filax-store";
import { trialAccountStats, type TrialOperation } from "@/lib/trial-operations";
export function TrialAnalysis({ operations, accountId, currency, since = 0 }: { operations: TrialOperation[]; accountId: string; currency: Currency; since?: number }) {
  const stats = trialAccountStats(operations, accountId, since);
  if (!stats.list.length) return null;
  return <section className="mt-3 border-t border-border pt-3 text-xs">
    <h3 className="mb-2 font-semibold text-brand-blue">Opérations d’essai · {stats.list.length}</h3>
    <dl className="grid grid-cols-2 gap-2 text-foreground">{[
      ["Dépôts d’essai", formatMoney(stats.incoming, currency)], ["Retraits / transferts d’essai", formatMoney(stats.outgoing, currency)],
      ["Frais d’essai", formatMoney(stats.fees, currency)], ["Échecs", String(stats.failed)],
    ].map(([label, value]) => <div key={label}><dt className="text-muted-foreground">{label}</dt><dd className="mt-1 font-semibold">{value}</dd></div>)}</dl>
  </section>;
}
