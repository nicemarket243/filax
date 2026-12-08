import { formatMoney, type Currency } from "@/lib/filax-store";
import { type TrialOperation } from "@/lib/trial-operations";
export function TrialHistory({ operations }: { operations: TrialOperation[] }) {
  return <div className="space-y-2">{operations.map((op) => <div key={op.id} className="rounded-lg bg-muted/40 px-3 py-2.5 text-xs text-foreground">
    <p className="font-semibold break-words">{op.summary}</p>
    <p className="mt-1 text-muted-foreground">{op.channelLabel ?? op.channel} · {op.accountName} · {new Date(op.createdAt).toLocaleString("fr-FR")}</p>
    <p className="mt-1">{formatMoney(op.amount, op.currency as Currency)} · Frais : {formatMoney(op.fee, op.currency as Currency)}</p>
    <p className="mt-1 text-brand-blue">Essai · {op.status === "failed" ? "Échec" : op.status === "cancelled" ? "Annulé" : op.status === "pending" ? "En attente" : "Effectué"}</p>
  </div>)}</div>;
}
