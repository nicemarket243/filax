import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { BackButton } from "@/components/back-button";
import { PageTitle, TextInput } from "@/components/filax/ui-kit";
import { supabase } from "@/integrations/supabase/client";
import { useDbUser, useIsAdmin } from "@/lib/filax-db";
import { formatMoney, type Currency } from "@/lib/filax-store";
import { COUNTRY_GROUPS, countryFlag } from "@/lib/countries";

export const Route = createFileRoute("/admin_/comptes")({
  head: () => ({
    meta: [
      { title: "Comptes FILAX — Back-office" },
      { name: "description", content: "Liste et statut de tous les comptes FILAX." },
      { property: "og:title", content: "Comptes FILAX — Back-office" },
      { property: "og:description", content: "Activer ou bloquer les comptes clients." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminAccounts,
});

type Row = {
  id: string; user_id: string; owner: string | null; filax_id: string | null; country: string | null; name: string; kind: string;
  currency: string; balance: number; available_balance: number; reserved_balance: number; bank_account_number: string | null; status: string;
};

function AdminAccounts() {
  const userId = useDbUser();
  const isAdmin = useIsAdmin(userId);
  const [rows, setRows] = useState<Row[]>([]);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const load = useCallback(async () => {
    const { data, error } = await supabase.rpc("admin_list_accounts_detail");
    if (error) return toast.error("Chargement impossible", { description: error.message });
    setRows((data ?? []) as Row[]);
  }, []);
  useEffect(() => {
    if (isAdmin) void load();
  }, [isAdmin, load]);
  const list = useMemo(() => {
    const s = q.toLowerCase();
    return rows.filter((r) => !s || [r.owner, r.filax_id, r.name].some((v) => v?.toLowerCase().includes(s)));
  }, [rows, q]);

  const toggle = async (r: Row) => {
    const next = r.status === "active" ? "blocked" : "active";
    const { error } = await supabase.rpc("admin_set_account_status", { _account: r.id, _status: next });
    if (error) return toast.error("Action impossible", { description: error.message });
    toast.success(next === "active" ? "Compte activé" : "Compte bloqué");
    void load();
  };

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col px-5 pb-16 pt-6">
      <BackButton fallbackTo="/admin" />
      <PageTitle title="Comptes FILAX" subtitle={`${rows.length} comptes`} />
      {!isAdmin ? (
        <p className="mt-6 text-center text-[0.8rem] text-muted-foreground">Accès réservé aux administrateurs FILAX.</p>
      ) : (
        <>
          <div className="mt-4"><TextInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher un client, un ID FILAX, un compte" /></div>
          <div className="mt-3 space-y-2">
            {list.map((r) => {
              const mine = r.user_id === userId;
              return (
                <div key={r.id} className="rounded-2xl bg-surface px-3.5 py-3 soft-shadow">
                  <div className="flex items-center justify-between gap-2">
                    <button type="button" onClick={() => setOpen(open === r.id ? null : r.id)} className="min-w-0 flex-1 text-left leading-tight">
                      <p className="truncate text-[0.8rem] font-bold text-foreground">{r.name}</p>
                      <p className="truncate text-[0.62rem] text-muted-foreground">{r.owner || "—"} · {r.filax_id} · {r.country ? `${countryFlag(r.country)} ${r.country}` : "—"}</p>
                      <p className="truncate text-[0.62rem] text-muted-foreground">{formatMoney(Number(r.balance), r.currency as Currency)}{r.kind === "main" ? ` · N° ${r.bank_account_number ?? "non attribué"}` : ""}</p>
                    </button>
                    {mine || r.kind === "main" ? (
                      <span className="shrink-0 text-[0.62rem] font-bold text-muted-foreground">{r.kind === "main" ? "Permanent" : "Protégé"}</span>
                    ) : (
                      <button type="button" onClick={() => void toggle(r)} className={`press shrink-0 rounded-xl px-3 py-1.5 text-[0.68rem] font-bold ${r.status === "active" ? "border border-border text-brand-red" : "bg-brand-green text-white"}`}>
                        {r.status === "active" ? "Bloquer" : "Activer"}
                      </button>
                    )}
                  </div>
                  {open === r.id && <AccountEditor row={r} onSaved={load} />}
                </div>
              );
            })}
          </div>
        </>
      )}
    </main>
  );
}

function AccountEditor({ row, onSaved }: { row: Row; onSaved: () => Promise<unknown> | void }) {
  const [balance, setBalance] = useState(String(row.balance));
  const [reason, setReason] = useState("");
  const [number, setNumber] = useState(row.bank_account_number ?? "");
  const [country, setCountry] = useState(row.country ?? "CD");
  const [busy, setBusy] = useState(false);
  const run = async (fn: () => PromiseLike<{ error: { message: string } | null }>, ok: string) => {
    setBusy(true);
    const { error } = await fn();
    setBusy(false);
    if (error) return toast.error("Enregistrement impossible", { description: error.message });
    toast.success(ok);
    await onSaved();
  };
  const field = "w-full rounded-xl border border-border bg-background px-3 py-2 text-[0.78rem] text-foreground outline-none focus:border-brand-blue";
  const btn = "press w-full rounded-xl bg-magnetide px-3 py-2 text-[0.72rem] font-bold text-white disabled:opacity-50";
  return (
    <div className="mt-3 space-y-3 border-t border-border pt-3">
      <p className="text-[0.62rem] text-muted-foreground">Disponible {formatMoney(Number(row.available_balance), row.currency as Currency)} · Réservé {formatMoney(Number(row.reserved_balance), row.currency as Currency)}</p>
      <div className="space-y-1.5">
        <label className="text-[0.66rem] font-bold text-foreground" htmlFor={`bal-${row.id}`}>Nouveau solde ({row.currency})</label>
        <input id={`bal-${row.id}`} inputMode="decimal" className={field} value={balance} onChange={(e) => setBalance(e.target.value)} />
        <input aria-label="Motif de l'ajustement" className={field} placeholder="Motif (obligatoire, visible dans l'historique)" value={reason} onChange={(e) => setReason(e.target.value)} />
        <button type="button" disabled={busy} className={btn} onClick={() => {
          const v = Number(balance.replace(",", "."));
          if (!Number.isFinite(v) || v < 0) return toast.error("Solde invalide");
          void run(() => supabase.rpc("admin_adjust_balance", { _account: row.id, _new_balance: v, _reason: reason }), "Solde ajusté et inscrit au journal");
        }}>Ajuster le solde</button>
      </div>
      {row.kind === "main" && (
        <div className="space-y-1.5">
          <label className="text-[0.66rem] font-bold text-foreground" htmlFor={`num-${row.id}`}>Numéro de compte bancaire (12 chiffres)</label>
          <input id={`num-${row.id}`} inputMode="numeric" maxLength={14} className={field} value={number} onChange={(e) => setNumber(e.target.value)} placeholder="Vide = en attente de la banque" />
          <button type="button" disabled={busy} className={btn} onClick={() => {
            const clean = number.replace(/\D/g, "");
            if (clean && clean.length !== 12) return toast.error("Le numéro doit contenir 12 chiffres");
            void run(() => supabase.rpc("admin_set_bank_account_number", { _account: row.id, _number: clean }), "Numéro de compte enregistré");
          }}>Enregistrer le numéro</button>
        </div>
      )}
      <div className="space-y-1.5">
        <label className="text-[0.66rem] font-bold text-foreground" htmlFor={`cty-${row.id}`}>Pays du client</label>
        <select id={`cty-${row.id}`} className={field} value={country} onChange={(e) => setCountry(e.target.value)}>
          {COUNTRY_GROUPS.map((g) => (
            <optgroup key={g.label} label={g.label}>
              {g.codes.map((c) => <option key={c} value={c}>{countryFlag(c)} {c}</option>)}
            </optgroup>
          ))}
        </select>
        <button type="button" disabled={busy} className={btn} onClick={() => void run(() => supabase.rpc("admin_set_country", { _user: row.user_id, _country: country }), "Pays mis à jour")}>Enregistrer le pays</button>
      </div>
    </div>
  );
}
