import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { line as d3Line, curveMonotoneX } from "d3-shape";
import { ArrowDownLeft, ArrowUpRight, History, Target, TrendingUp } from "lucide-react";

import { AppHeader, BottomNav } from "@/components/filax/shell";
import { Coffre } from "@/components/filax/coffre";
import { Button } from "@/components/ui/button";
import { GoalEvolution, type GeneralGoal } from "@/components/filax/goal-evolution";
import { Modal, PageTitle, ProgressBar, accentVar } from "@/components/filax/ui-kit";
import { DISCOVERY_ACCOUNTS } from "@/lib/discovery-data";
import { forAccount, useActiveAccount } from "@/lib/account-context";
import { useTrialIdentity } from "@/lib/use-trial-identity";
import { useTrialOperations } from "@/lib/use-trial-operations";
import { trialOpsForAccount } from "@/lib/trial-operations";
import { TrialAnalysis } from "@/components/filax/trial-analysis";
import { TrialHistory } from "@/components/filax/trial-history";
import { useI18n } from "@/lib/i18n";
import { CDF_PER_USD, DAY, balanceSeries, isIn, periodStats, toUsd } from "@/lib/analyse-stats";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useDbUser, useDbAccounts, useDbTransactions, useDbGoals } from "@/lib/filax-db";
import {
  METHOD_LABEL,
  formatDate,
  formatMoney,
  pct,
  type Transaction,
} from "@/lib/filax-store";

export const Route = createFileRoute("/analyse")({
  head: () => ({
    meta: [
      { title: "Analyse de vos finances — FILAX" },
      { name: "description", content: "Visualisez vos entrées, sorties et l'évolution de votre épargne compte par compte." },
      { property: "og:title", content: "Analyse financière FILAX" },
      { property: "og:description", content: "Entrées, sorties et progression de votre épargne en un coup d'œil." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AnalysePage,
});

const PERIODS: { key: string; label: string; ms: number | null }[] = [
  { key: "7j", label: "7 jours", ms: 7 * DAY },
  { key: "30j", label: "30 jours", ms: 30 * DAY },
  { key: "12m", label: "12 mois", ms: 365 * DAY },
  { key: "all", label: "Tout", ms: null },
];

function AnalysePage() {
  const { t } = useI18n();
  const userId = useDbUser();
  const db = useDbAccounts(userId);
  const dbTx = useDbTransactions(userId, db.accounts);
  const live = !!userId;
  const identity = useTrialIdentity();
  const [activeId, selectAccount] = useActiveAccount(identity.scope);
  const availableAccounts = live ? db.accounts ?? [] : DISCOVERY_ACCOUNTS;
  const active = availableAccounts.find((account) => account.id === activeId) ?? availableAccounts[0];
  const accounts = active ? [active] : [];
  const trialOps = useTrialOperations(identity.scope);
  const accountTrialOps = trialOpsForAccount(trialOps, active?.id ?? "");
  const dbGoals = useDbGoals(userId);
  const goals = forAccount(live ? dbGoals.goals ?? [] : [], active?.id);
  const transactions = forAccount(live ? dbTx.transactions ?? [] : [], active?.id);
  const [disputeTx, setDisputeTx] = useState<Transaction | null>(null);
  const [reason, setReason] = useState("");
  const [sending, setSending] = useState(false);
  const sendDispute = async () => {
    if (!disputeTx || !userId || reason.trim().length < 10 || sending) return;
    setSending(true);
    const uuid = /^[0-9a-f-]{36}$/i.test(disputeTx.id) ? disputeTx.id : null;
    const { error } = await supabase.from("disputes").insert({ user_id: userId, transaction_id: uuid, reason: reason.trim().slice(0, 1000) });
    setSending(false);
    if (error) return void toast.error("Réclamation non envoyée", { description: error.message });
    toast.success("Réclamation envoyée à l'équipe FILAX");
    setDisputeTx(null); setReason("");
  };
  const [periodKey, setPeriodKey] = useState<string | null>(null);
  const [point, setPoint] = useState<number | null>(null);
  const [goalId, setGoalId] = useState<string | null>(null);

  // Période par défaut : la plus courte qui contient la dernière opération confirmée.
  const autoKey = useMemo(() => {
    const last = transactions.reduce((m, t) => (!t.status || t.status === "confirmed") && t.at > m ? t.at : m, 0);
    if (!last) return "30j";
    const age = Date.now() - last;
    return PERIODS.find((p) => p.ms != null && age <= p.ms)?.key ?? "all";
  }, [transactions]);
  const activeKey = periodKey ?? autoKey;
  const period = PERIODS.find((p) => p.key === activeKey) ?? PERIODS[1] ?? { key: "30j", label: "30 jours", ms: 30 * DAY };
  const totalUsd = accounts.reduce((s, a) => s + toUsd(a.balance, a.currency), 0);
  const allTx = useMemo(() => {
    const since = period.ms ? Date.now() - period.ms : 0;
    return transactions.filter((t) => t.at >= since).sort((a, b) => b.at - a.at);
  }, [transactions, period.ms]);
  const accName = (id: string) => accounts.find((a) => a.id === id)?.name ?? "Compte";

  const stats = useMemo(() => periodStats(transactions, period.ms, Date.now()), [transactions, period.ms]);

  // Courbe agrégée de tous les comptes (en USD).
  const series = useMemo(() => balanceSeries(stats.list, totalUsd, period.ms, Date.now()), [stats.list, totalUsd, period.ms]);

  const w = 300;
  const h = 120;
  const values = series.map((p) => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const t0 = series[0]?.at ?? Date.now();
  const tSpan = Math.max(1, (series[series.length - 1]?.at ?? t0) - t0);
  const flat = max === min;
  const coords = series.map((p) => [((p.at - t0) / tSpan) * w, flat ? h / 2 : h - ((p.value - min) / span) * (h - 20) - 10] as const);
  const line = d3Line<readonly [number, number]>().x((p) => p[0]).y((p) => p[1]).curve(curveMonotoneX)(coords) ?? "";
  const area = `${line} L${w},${h} L0,${h} Z`;
  const selected = point != null ? series[point] : null;
  const selectedColor = selected?.tx ? (isIn(selected.tx) ? "var(--brand-green)" : "var(--brand-red)") : "var(--brand-blue)";
  const scrub = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * w;
    let best = 0;
    coords.forEach((c, i) => { if (Math.abs(c[0] - x) < Math.abs((coords[best]?.[0] ?? 0) - x)) best = i; });
    setPoint(best);
  };

  const totalFlow = stats.inflow + stats.outflow || 1;
  const methods = [...stats.byMethod.entries()].sort((a, b) => b[1] - a[1]);
  const generalGoals: GeneralGoal[] = [
    ...accounts.flatMap((a) => a.target && a.target > 0 ? [{ id: `account-${a.id}`, name: a.name, accountId: a.id, target: a.target, saved: a.balance, currency: a.currency, kind: "account" as const }] : []),
    ...goals.map((g) => ({ ...g, id: `goal-${g.id}`, kind: "goal" as const })),
  ];
  const selectedGoal = generalGoals.find((g) => g.id === goalId);

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col px-5 pb-28 pt-6">
      <AppHeader />

      <PageTitle title="Analyse" subtitle={active?.name ?? "Votre compte"} />
      <FieldAccount accounts={availableAccounts} value={active?.id ?? ""} onChange={(id) => { selectAccount(id); setPoint(null); setGoalId(null); setDisputeTx(null); }} />


      <div data-testid="portfolio-card" className="premium-blue-surface mt-5 rounded-3xl p-5 text-photo-foreground soft-shadow">
        <p className="text-[0.7rem] text-photo-foreground/80">{active?.name ?? "Compte"}</p>
        <p className="mt-1 text-[1.9rem] font-extrabold leading-none tracking-tight">{formatMoney(totalUsd, "USD")}</p>
        <p className="mt-2 text-[0.65rem] text-photo-foreground/80">
          {t("Converti en USD")} (1 $ = {CDF_PER_USD.toLocaleString("fr-FR")} FC) · {stats.list.length} {t("opération(s)")}
        </p>
      </div>

      <div className="mt-4 flex gap-1.5 rounded-full bg-muted p-1">
        {PERIODS.map((p) => (
          <Button
            variant="ghost"
            key={p.key}
            type="button"
            onClick={() => {
              setPeriodKey(p.key);
              setPoint(null);
            }}
            className={`press flex-1 rounded-full py-2 text-[0.68rem] font-bold transition ${
              p.key === activeKey ? "bg-surface text-brand-blue soft-shadow" : "text-muted-foreground"
            }`}
          >
            {p.label}
          </Button>
        ))}
      </div>

      <div className="mt-4 rounded-3xl border border-border bg-surface p-4 soft-shadow">
        <div className="flex items-start justify-between">
          <p className="text-[0.7rem] font-semibold text-muted-foreground">Évolution du compte</p>
          <p className="text-[0.7rem] font-bold text-foreground">{formatMoney(selected ? selected.value : totalUsd, "USD")}</p>
        </div>
        <svg
          viewBox={`0 0 ${w} ${h}`}
          className="mt-2 w-full touch-none select-none overflow-visible"
          role="img"
          aria-label="Évolution du compte"
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); scrub(e); }}
          onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) scrub(e); }}
          onPointerUp={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId); setPoint(null); }}
          onPointerCancel={() => setPoint(null)}
          onLostPointerCapture={() => setPoint(null)}
        >
          <defs>
            <linearGradient id="analyse-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--brand-blue)" stopOpacity="0.25" />
              <stop offset="100%" stopColor="var(--brand-blue)" stopOpacity="0" />
            </linearGradient>
            <filter id="analyse-glow"><feGaussianBlur stdDeviation="3" /></filter>
          </defs>
          <path d={area} fill="url(#analyse-grad)" />
          <path data-testid="resting-curve" d={line} fill="none" stroke="var(--brand-blue)" strokeWidth={2.5} strokeLinecap="round" />
          {coords.length === 1 && <circle cx={coords[0]?.[0]} cy={coords[0]?.[1]} r={4} fill="var(--brand-blue)" />}
          {point != null && point > 0 && coords[point] && coords[point - 1] && (
            <path data-testid="active-segment" d={d3Line<readonly [number, number]>().x((p) => p[0]).y((p) => p[1]).curve(curveMonotoneX)(coords.slice(Math.max(0, point - 2), point + 1)) ?? ""} fill="none" stroke={selectedColor} strokeWidth={3.5} strokeLinecap="round" />
          )}
          {selected && point != null && coords[point] && (
            <g data-testid="chart-crosshair" className="pointer-events-none">
              <line x1={coords[point][0]} y1={0} x2={coords[point][0]} y2={h} stroke="var(--foreground)" strokeOpacity={0.35} strokeDasharray="3 3" />
              <circle cx={coords[point][0]} cy={coords[point][1]} r={9} fill={selectedColor} opacity={0.25} />
              <circle cx={coords[point][0]} cy={coords[point][1]} r={4.5} fill="var(--surface)" stroke={selectedColor} strokeWidth={2.5} />
            </g>
          )}
        </svg>
        <div className="mt-1 flex justify-between text-[0.58rem] text-muted-foreground">
          <span>{new Date(t0).toLocaleDateString(undefined, { day: "numeric", month: "short", year: period.ms && period.ms <= 30 * DAY ? undefined : "2-digit" })}</span>
          <span>{t("Aujourd'hui")}</span>
        </div>
        {stats.list.length === 0 && !selected && <p className="mt-2 rounded-xl bg-muted/50 px-3 py-2 text-center text-[0.64rem] text-muted-foreground">{t("Aucune opération sur cette période")} ({t(period.label)}). {t("Le solde est resté stable.")}</p>}
        <div className="mt-2 min-h-12" aria-live="polite">
          {selected && <div data-testid="chart-tooltip" className="rounded-xl bg-muted/50 px-3 py-2 text-center text-[0.66rem] leading-relaxed">
            <p className="font-semibold text-foreground">{new Date(selected.at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "medium" })} · {t(period.label ?? "Tout")}</p>
            <p className="font-bold" style={{ color: selectedColor }}>{formatMoney(selected.value, "USD")}</p>
            {selected.tx && <p className="text-muted-foreground">{selected.tx.label} · {accName(selected.tx.accountId)} · {formatMoney(selected.tx.amount, selected.tx.currency)}</p>}
          </div>}
        </div>
      </div>

      {active && <TrialAnalysis operations={accountTrialOps} accountId={active.id} currency={active.currency} since={period.ms ? Date.now() - period.ms : 0} />}

      <Link to="/depenses" className="press mt-2 flex items-center justify-between rounded-xl border border-border bg-surface/70 px-3 py-1.5 text-[0.7rem] font-semibold">
        <span>{t("Factures et reçus")}</span>
        <span className="text-brand-blue">{t("Importer")} →</span>
      </Link>

      <div className="mt-4 grid grid-cols-3 gap-2">
        <StatCard label="Entrées" value={formatMoney(stats.inflow, "USD")} color="brand-green" icon={<ArrowDownLeft className="h-3.5 w-3.5" />} />
        <StatCard label="Sorties" value={formatMoney(stats.outflow, "USD")} color="brand-red" icon={<ArrowUpRight className="h-3.5 w-3.5" />} />
        <StatCard
          label="Solde net"
          value={`${stats.net >= 0 ? "+" : "−"}${formatMoney(Math.abs(stats.net), "USD")}`}
          color={stats.net >= 0 ? "brand-blue" : "brand-red"}
          icon={<TrendingUp className="h-3.5 w-3.5" />}
        />
      </div>

      <div className="mt-4">
        <Coffre key={`methods-${active?.id}`} title="Répartition par moyen" subtitle="Montants par moyen de paiement" icon={<TrendingUp className="h-4 w-4" />} badge={`${methods.length}`}>
        <div className="space-y-2.5">
          {methods.map(([m, amount]) => (
            <div key={m}>
              <div className="flex items-center justify-between text-[0.68rem]">
                <span className="font-semibold text-foreground">{METHOD_LABEL[m]}</span>
                <span className="text-muted-foreground">{formatMoney(amount, "USD")}</span>
              </div>
              <div className="mt-1">
                <ProgressBar value={Math.round((amount / totalFlow) * 100)} color="brand-blue" />
              </div>
            </div>
          ))}
          {methods.length === 0 && <p className="text-[0.68rem] text-muted-foreground">Aucune opération sur cette période.</p>}
        </div>
        </Coffre>
      </div>

      <div className="mt-4 space-y-3">
        <Coffre key={`goals-${active?.id}`} title="Objectifs d’épargne" subtitle={active?.name ?? "Compte"} icon={<Target className="h-4 w-4" />} badge={`${generalGoals.length}`}>
          <div className="space-y-4">
            {accounts.map((account) => {
              const list = generalGoals.filter((g) => g.accountId === account.id);
              return <div key={account.id}>
                <h3 className="mb-2 text-xs font-semibold text-muted-foreground">{account.name}</h3>
                {list.length ? <div className="space-y-2">{list.map((goal) => (
                  <Button key={goal.id} variant="ghost" onClick={() => setGoalId(goal.id)} className="h-auto w-full flex-col items-stretch gap-1.5 whitespace-normal rounded-2xl bg-muted/40 px-3 py-2.5 text-left">
                    <span className="flex items-center justify-between gap-2 text-xs"><span className="min-w-0 break-words font-semibold">{goal.name}</span><span className="shrink-0 font-bold text-brand-green">{pct(goal.saved, goal.target)}%</span></span>
                    <ProgressBar value={pct(goal.saved, goal.target)} color={account.color} />
                    <span className="text-[0.65rem] text-muted-foreground">{formatMoney(goal.saved, goal.currency)} / {formatMoney(goal.target, goal.currency)}</span>
                  </Button>
                ))}</div> : <p className="text-[0.65rem] text-muted-foreground">Aucun objectif sur ce compte pour l'instant.</p>}
              </div>;
            })}
            {!accounts.length && <p className="text-xs text-muted-foreground">Aucun objectif sur ce compte pour l'instant.</p>}
          </div>
        </Coffre>

        <Coffre key={`history-${active?.id}`} title="Historique" subtitle={active?.name ?? "Compte"} icon={<History className="h-4 w-4" />} badge={`${allTx.length + accountTrialOps.filter((op) => !period.ms || Date.parse(op.createdAt) >= Date.now() - period.ms).length}`}>
          <div className="space-y-2">
            {dbTx.error && <div role="alert" className="text-xs text-brand-red"><p>Impossible de charger l’historique.</p><Button variant="ghost" onClick={() => void dbTx.refresh()}>Réessayer</Button></div>}
            {live && !dbTx.transactions && !dbTx.error && <p className="text-xs text-muted-foreground">Chargement…</p>}
            {allTx.map((t) => (
              <div key={t.id} className="flex items-center justify-between rounded-2xl bg-muted/40 px-3 py-2.5">
                <div className="min-w-0 leading-tight">
                  <p className="truncate text-[0.78rem] font-semibold text-foreground">{t.label}</p>
                  <p className="truncate text-[0.62rem] text-muted-foreground">
                    {accName(t.accountId)} · {formatDate(t.at)} · {t.origin ?? METHOD_LABEL[t.method]}
                  </p>
                </div>
                <span className="shrink-0 text-right leading-tight">
                  <span className="block text-[0.8rem] font-bold" style={{ color: accentVar(isIn(t) ? "brand-green" : "brand-red") }}>
                    {isIn(t) ? "+" : "−"}
                    {formatMoney(t.amount, t.currency)}
                  </span>
                  <span className="block text-[0.55rem] font-bold text-muted-foreground">{t.currency}</span>
                  {live && <button type="button" onClick={() => setDisputeTx(t)} className="press mt-0.5 text-[0.55rem] font-bold text-brand-red underline">Signaler</button>}
                </span>
              </div>
            ))}
            <TrialHistory operations={accountTrialOps.filter((op) => !period.ms || Date.parse(op.createdAt) >= Date.now() - period.ms)} />
            {allTx.length === 0 && accountTrialOps.length === 0 && (
              <p className="rounded-2xl bg-muted/40 px-3 py-4 text-center text-[0.7rem] text-muted-foreground">Aucune opération.</p>
            )}
          </div>
        </Coffre>
      </div>

      <Modal open={!!disputeTx} onOpenChange={(o) => { if (!o) setDisputeTx(null); }} title="Signaler un problème" subtitle={disputeTx ? `${disputeTx.label} · ${formatMoney(disputeTx.amount, disputeTx.currency)}` : undefined}>
        <div className="space-y-3">
          <textarea value={reason} onChange={(e) => setReason(e.target.value)} maxLength={1000} rows={4} placeholder="Décrivez le problème (10 caractères minimum)" className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none" />
          <Button className="w-full" disabled={sending || reason.trim().length < 10} onClick={() => void sendDispute()}>{sending ? "Envoi…" : "Envoyer la réclamation"}</Button>
          <p className="text-[0.62rem] text-muted-foreground">Votre réclamation arrive dans le back-office FILAX. Vous serez notifié de la décision.</p>
        </div>
      </Modal>

      <Modal open={!!selectedGoal} onOpenChange={(open) => { if (!open) setGoalId(null); }} title={selectedGoal?.name ?? "Objectif"} subtitle={selectedGoal ? accName(selectedGoal.accountId) : undefined}>
        {selectedGoal && <div className="space-y-5">
          <div><p className="text-2xl font-bold text-brand-green">{formatMoney(selectedGoal.saved, selectedGoal.currency)}</p><p className="mt-1 text-xs text-muted-foreground">{t("Objectif financier")} · {formatMoney(selectedGoal.target, selectedGoal.currency)}</p><div className="mt-3"><ProgressBar value={pct(selectedGoal.saved, selectedGoal.target)} /></div></div>
          <GoalEvolution goal={selectedGoal} transactions={transactions} />
        </div>}
      </Modal>
      <BottomNav />
    </main>
  );
}

function StatCard({
  label,
  value,
  color,
  icon,
}: {
  label: string;
  value: string;
  color: Parameters<typeof accentVar>[0];
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-border bg-surface px-3 py-2.5 leading-tight soft-shadow">
      <span className="flex items-center gap-1 text-[0.6rem] text-muted-foreground">
        <span style={{ color: accentVar(color) }}>{icon}</span>
        {label}
      </span>
      <p className="mt-1 text-[0.72rem] font-bold" style={{ color: accentVar(color) }}>
        {value}
      </p>
    </div>
  );
}

function FieldAccount({ accounts, value, onChange }: { accounts: { id: string; name: string }[]; value: string; onChange: (id: string) => void }) {
  return <label className="mt-3 text-xs text-muted-foreground">Compte analysé<select className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-foreground" value={value} onChange={(event) => onChange(event.target.value)}>{accounts.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}</select></label>;
}
