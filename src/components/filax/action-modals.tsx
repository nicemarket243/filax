import { useEffect, useState } from "react";
import { buildAppInvitationLink, PUBLIC_SITE_ORIGIN } from "@/lib/app-share";
import { toast } from "sonner";
import { Check, Copy, QrCode, Search, Share2 } from "lucide-react";

import {
  ACCOUNT_ICONS,
  GROUP_ICONS,
  formatMoney,
  isLocked,
  useFilax,
  spendableBalance,
  type Account,
  type Currency,
  type Goal,
  type Group,
  type TxMethod,
} from "@/lib/filax-store";

import { Field, Modal, PrimaryButton, TextInput, accentVar } from "@/components/filax/ui-kit";
import { VisualPicker } from "./visual-picker";
import { newOperationKey, subaccountSchema, type SubaccountInput } from "@/lib/filax-db";
import { TransactionReview } from "./transaction-review";
import { canReviewOutflow, transactionFee } from "@/lib/transaction-review";
import { QrScanModal, ReceiveQrModal } from "@/components/filax/qr-scanner";
import { recordTrialOp } from "@/lib/trial-operations";
import { TrialCashModal } from "./trial-cash-modal";
import { useTrialIdentity } from "@/lib/use-trial-identity";


function AccountSelect({
  accounts,
  value,
  onChange,
  hideLocked = false,
}: {
  accounts: Account[];
  value: string;
  onChange: (v: string) => void;
  hideLocked?: boolean;
}) {
  const list = hideLocked ? accounts.filter((a) => !isLocked(a)) : accounts;
  return (
    <Field label="Compte">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground outline-none focus:border-brand-blue"
      >
        {list.map((a) => (
          <option key={a.id} value={a.id}>
            {a.name} — {formatMoney(hideLocked ? spendableBalance(a) : a.balance, a.currency)}
          </option>
        ))}
      </select>
    </Field>
  );
}

function useAmount(open: boolean) {
  const [amount, setAmount] = useState("");
  useEffect(() => {
    if (!open) setAmount("");
  }, [open]);
  return [amount, setAmount, Number(amount) || 0] as const;
}

/* ---------------- Dépôt ---------------- */

type CashModalProps = {
  open: boolean; onOpenChange: (open: boolean) => void; accounts: Account[]; defaultAccountId: string;
  onConfirm: (accountId: string, amount: number, method: TxMethod, accountPin?: string, globalPin?: string) => void | Promise<void>; requirePin?: boolean;
};
export function DepositModal(props: CashModalProps) {
  const identity = useTrialIdentity();
  return <TrialCashModal open={props.open} onOpenChange={props.onOpenChange} account={props.accounts.find((account) => account.id === props.defaultAccountId)} kind="deposit" {...identity} />;
}
export function WithdrawModal(props: CashModalProps) {
  const identity = useTrialIdentity();
  return <TrialCashModal open={props.open} onOpenChange={props.onOpenChange} account={props.accounts.find((account) => account.id === props.defaultAccountId)} kind="withdraw" {...identity} />;
}

/* ---------------- Transfert ---------------- */

const DIRECTORY = [
  { name: "Grace Mukendi", id: "FLX-1029-GM", phone: "+243 815 220 110" },
  { name: "Patrick Lukusa", id: "FLX-3391-PL", phone: "+243 819 771 004" },
  { name: "Sarah Kabeya", id: "FLX-7734-SK", phone: "+243 990 118 226" },
  { name: "David Tshimanga", id: "FLX-5580-DT", phone: "+243 822 445 909" },
];

export function TransferModal({
  open,
  onOpenChange,
  accounts,
  defaultAccountId,
  requirePin,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  accounts: Account[];
  defaultAccountId: string;
  onConfirm: (accountId: string, amount: number, recipient: string, extra?: { filaxId?: string; pin?: string; accountPin?: string; external?: boolean; operationKey?: string }) => void | Promise<void>;
  /** Mode base réelle : demande le code secret et accepte un ID FILAX saisi. */
  requirePin?: boolean;
}) {
  const identity = useTrialIdentity();
  const [accountId, setAccountId] = useState(defaultAccountId);
  const [mode, setMode] = useState<"filax" | "bank">("filax");
  const [query, setQuery] = useState("");
  const [recipient, setRecipient] = useState<(typeof DIRECTORY)[number] | null>(null);
  const [scan, setScan] = useState(false);
  const [amount, setAmount, value] = useAmount(open);

  useEffect(() => {
    setAccountId(defaultAccountId);
    if (!open) {
      setQuery("");
      setRecipient(null);
      setMode("filax");

    }
  }, [defaultAccountId, open]);

  // Mode réel : recherche d'un vrai membre par ID FILAX, téléphone ou e-mail.
  const [found, setFound] = useState<(typeof DIRECTORY)[number] | null>(null);
  useEffect(() => {
    setFound(null);
    const q = query.trim();
    if (!open || !requirePin || q.length < 5) return;
    let alive = true;
    const t = setTimeout(async () => {
      const { supabase } = await import("@/integrations/supabase/client");
      const { data } = await supabase.rpc("find_recipient", { _identifier: q });
      const r = (data as { name: string; filax_id: string }[] | null)?.[0];
      if (alive && r) setFound({ name: r.name || r.filax_id, id: r.filax_id, phone: "Membre FILAX vérifié" });
    }, 350);
    return () => { alive = false; clearTimeout(t); };
  }, [query, requirePin, open]);
  const results = requirePin
    ? (found ? [found] : [])
    : query
      ? DIRECTORY.filter((d) => [d.name, d.id, d.phone].some((f) => f.toLowerCase().includes(query.toLowerCase())))
      : [];

  const [pinOpen, setPinOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewPin, setReviewPin] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { setPinOpen(false); setReviewOpen(false); setReviewPin(""); }, [open]);
  const sendWith = async (pin: string) => {
    if (busy || !source || !canReviewOutflow(value, spendableBalance(source), pin, recipient?.name ?? "")) return;
    setBusy(true);
    const label = recipient?.name ?? "";
    try {
      recordTrialOp(identity.scope, { kind: "transfer", accountId: source.id, accountName: source.name, currency: source.currency, amount: value, fee: transactionFee(value), channel: "filax", destination: `${label} · ${recipient?.id ?? ""}`, status: "confirmed" });
    } catch (e) {
      toast.error("Transfert échoué", { description: (e as Error).message });
      setReviewOpen(false); setReviewPin("");
      return;
    } finally { setBusy(false); }
    setReviewOpen(false); setReviewPin("");
    setPinOpen(false);
    onOpenChange(false);
    toast.success("Transfert enregistré · Essai", { description: `Vers ${label}. Aucun solde modifié et aucun argent reçu réellement.` });
  };
  const source = accounts.find((a) => a.id === accountId);
  const ready = mode === "filax" && !!source && Number.isFinite(value) && value > 0 && value + transactionFee(value) <= spendableBalance(source) && !!recipient;
  const prepareReview = async (pin: string) => {
    if (!source || !canReviewOutflow(value, spendableBalance(source), pin, recipient?.name ?? "")) return;
    setPinOpen(false); setReviewPin(pin); setReviewOpen(true);
  };

  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Envoyer de l'argent" subtitle="Vers un membre FILAX, une autre banque ou une carte">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-muted p-1">
          {([
            ["filax", "Membre FILAX"],
            ["bank", "Autre banque / carte"],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setMode(id)}
              className={`press rounded-lg py-2 text-[0.72rem] font-bold ${
                mode === id ? "bg-surface text-foreground soft-shadow" : "text-muted-foreground"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {mode === "filax" ? (
          <>
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[0.7rem] font-semibold text-muted-foreground">Destinataire</span>
                <button
                  type="button"
                  aria-label="Scanner un QR code"
                  onClick={() => setScan(true)}
                  className="press flex h-7 w-7 items-center justify-center rounded-lg border border-border text-brand-blue"
                >
                  <QrCode className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <TextInput
                  className="pl-9"
                  placeholder="Grace, FLX-1029-GM, +243…"
                  value={recipient ? recipient.name : query}
                  onChange={(e) => {
                    setRecipient(null);
                    setQuery(e.target.value);
                  }}
                />
              </div>
            </div>

            {recipient ? (
              <div className="flex items-center gap-3 rounded-xl bg-muted px-3 py-2.5">
                <Check className="h-4 w-4 text-brand-green" />
                <div className="leading-tight">
                  <p className="text-[0.78rem] font-bold text-foreground">{recipient.name}</p>
                  <p className="text-[0.65rem] text-muted-foreground">
                    {recipient.id} · {recipient.phone}
                  </p>
                </div>
              </div>
            ) : (
              <>
              {results.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRecipient(r)}
                  className="press flex w-full items-center justify-between rounded-xl border border-border px-3 py-2.5 text-left"
                >
                  <span className="text-[0.78rem] font-semibold text-foreground">{r.name}</span>
                  <span className="text-[0.65rem] text-muted-foreground">{r.id}</span>
                </button>
              ))}
              </>
            )}
          </>
        ) : (
          <p role="status" className="text-sm text-muted-foreground">Les transferts externes sont indisponibles tant que le prestataire n’est pas connecté.</p>
        )}

        <p className="text-sm text-muted-foreground">Compte concerné : {source?.name}</p>

        <Field label="Montant">
          <TextInput inputMode="decimal" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </Field>

        <PrimaryButton
          disabled={!ready}
          onClick={() => {
            if (mode === "filax" && !recipient) return;
            setPinOpen(true);
          }}
        >
          Envoyer maintenant
        </PrimaryButton>
      </div>
      <Modal open={open && pinOpen} onOpenChange={setPinOpen} title="Code FILAX · Essai">
        <Field label="Code à 4 chiffres"><TextInput type="password" inputMode="numeric" autoComplete="off" maxLength={4} value={reviewPin} onChange={(event) => setReviewPin(event.target.value.replace(/\D/g, "").slice(0, 4))} /></Field>
        <p className="my-3 text-xs text-muted-foreground">Simulation : aucun argent réel et aucune vérification du code bancaire.</p>
        <PrimaryButton disabled={reviewPin.length !== 4} onClick={() => void prepareReview(reviewPin)}>Continuer</PrimaryButton>
      </Modal>
      <TransactionReview open={open && reviewOpen} onOpenChange={(o) => { if (!busy) { setReviewOpen(o); if (!o) setReviewPin(""); } }} amount={value} currency={source?.currency ?? "USD"} account={source?.name ?? ""} recipient={`${recipient?.name ?? ""} · ${recipient?.id ?? ""}`} method="Membre FILAX" busy={busy} onConfirm={() => void sendWith(reviewPin)} />

      <QrScanModal
        open={scan}
        onOpenChange={setScan}
        onResult={(v) => {
          if (requirePin) { setRecipient(null); setQuery(v); return; }
          const found = DIRECTORY.find((d) => d.id.toLowerCase() === v.toLowerCase());
          if (found) {
            setRecipient(found);
            toast.success("Destinataire identifié", { description: `${found.name} · ${found.id}` });
          } else {
            setRecipient(null); setQuery(v);
          }
        }}
      />
    </Modal>
  );
}



/* ---------------- Créer un compte ---------------- */

const LOCK_OPTIONS: [number, string][] = [
  [0, "Épargne libre (sans blocage)"], [7, "7 jours"], [30, "1 mois"], [90, "3 mois"], [180, "6 mois"],
  [365, "1 an"], [730, "2 ans"], [1095, "3 ans"], [1825, "5 ans"],
];

export function NewAccountModal({ open, onOpenChange, onConfirm, accounts, defaultParentId }: {
  open: boolean; onOpenChange: (o: boolean) => void; accounts: Account[]; defaultParentId?: string;
  onConfirm: (a: SubaccountInput) => void | Promise<void>;
}) {
  const principals = accounts.filter((a) => a.kind === "main" || /principal|courant/i.test(a.name));
  const [parentId, setParentId] = useState("");
  const [name, setName] = useState("");
  const [target, setTarget] = useState("");
  const [pin, setPin] = useState("");
  const [visualKey, setVisualKey] = useState("bank-modern");
  const [lockDays, setLockDays] = useState(0);
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) { setParentId(principals.find((a) => a.id === defaultParentId)?.id ?? principals[0]?.id ?? ""); setName(""); setTarget(""); setPin(""); setLockDays(0); setStep(0); } }, [open, defaultParentId]);
  const parent = principals.find((a) => a.id === parentId);
  const subCount = accounts.filter((a) => a.kind && a.kind !== "main").length;
  const lockEnd = lockDays ? Date.now() + lockDays * 86_400_000 : null;
  const valid = !!parent && subCount < 8 && name.trim().length >= 2 && name.trim().length <= 80 && Number(target) > 0 && Number(target) <= 1000000000000 && /^\d{4}$/.test(pin);
  const create = async () => {
    if (!parent || busy) return;
    setBusy(true);
    try { const input = subaccountSchema.parse({ name, parentAccountId: parent.id, currency: parent.currency, target: Number(target), pin, visualKey, icon: "wallet", lockedUntil: lockEnd }); await onConfirm(input); setPin(""); onOpenChange(false); toast.success(lockEnd ? "Sous-compte créé et verrouillé" : "Sous-compte créé"); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Création impossible"); setStep(0); }
    finally { setBusy(false); }
  };
  if (step > 0) {
    return <Modal open={open} onOpenChange={onOpenChange} title={step === 1 ? "Confirmer le blocage" : "Engagement définitif"}>
      <div className="space-y-4">
        {step === 1 ? (
          <p className="text-sm text-foreground">Voulez-vous confirmer le blocage de ces fonds pour la durée sélectionnée ?<br /><span className="text-muted-foreground">Jusqu'au {new Date(lockEnd!).toLocaleDateString("fr-FR")}.</span></p>
        ) : (
          <p role="alert" className="rounded-xl border border-brand-red/40 bg-brand-red/10 p-3 text-sm font-semibold text-brand-red">Attention : En confirmant ce verrouillage, aucun retour en arrière n'est possible. Vos fonds seront strictement inaccessibles jusqu'à la date d'échéance.</p>
        )}
        <div className="flex gap-2">
          <button type="button" className="press flex-1 rounded-xl border border-border py-3 text-sm font-bold text-muted-foreground" onClick={() => setStep(0)}>Annuler</button>
          <div className="flex-1">{step === 1
            ? <PrimaryButton onClick={() => setStep(2)}>Confirmer</PrimaryButton>
            : <PrimaryButton color="brand-red" disabled={busy} onClick={create}>{busy ? "Verrouillage…" : "J'accepte définitivement"}</PrimaryButton>}</div>
        </div>
      </div>
    </Modal>;
  }
  return <Modal open={open} onOpenChange={onOpenChange} title="Créer un sous-compte">
    <div className="space-y-4">
      <Field label="Compte Principal de rattachement"><select value={parentId} onChange={(e) => setParentId(e.target.value)} className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground">{principals.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></Field>
      {!parent && <p className="text-sm text-destructive">Choisissez votre Compte Principal</p>}
      <Field label="Nom du sous-compte"><TextInput maxLength={80} placeholder="Compte Mariage" value={name} onChange={(e) => setName(e.target.value)} /></Field>
      <Field label="Objectif financier"><TextInput inputMode="decimal" placeholder={parent?.currency ?? "USD"} value={target} onChange={(e) => setTarget(e.target.value)} /></Field>
      <Field label="Code du sous-compte (4 chiffres)"><TextInput type="password" inputMode="numeric" autoComplete="new-password" maxLength={4} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} /></Field>
      <Field label="Visuel"><VisualPicker value={visualKey} onChange={setVisualKey} /></Field>
      <Field label="Durée de blocage"><select value={lockDays} onChange={(e) => setLockDays(Number(e.target.value))} className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground">
        {LOCK_OPTIONS.map(([d, l]) => <option key={d} value={d}>{l}</option>)}
      </select></Field>
      {lockEnd && <p className="text-[0.72rem] text-muted-foreground">Échéance : {new Date(lockEnd).toLocaleDateString("fr-FR")} — aucun déblocage anticipé possible.</p>}
      {subCount >= 8 && <p className="text-sm text-destructive">Limite atteinte : 8 sous-comptes maximum (10 comptes au total)</p>}
      <PrimaryButton disabled={!valid || busy} onClick={() => (lockEnd ? setStep(1) : void create())}>{busy ? "Création en cours…" : "Créer / Confirmer le compte"}</PrimaryButton>
    </div>
  </Modal>;
}

/* ---------------- Créer un groupe ---------------- */

export function NewGroupModal({
  open,
  onOpenChange,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onConfirm: (g: { name: string; description: string; icon: string; target: number; currency: Currency }) => void | Promise<void>;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [icon, setIcon] = useState(GROUP_ICONS[0]!);
  const [target, setTarget] = useState("");

  useEffect(() => {
    if (!open) {
      setName("");
      setDescription("");
      setTarget("");
    }
  }, [open]);

  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Créer un groupe" subtitle="Mariage, voyage, église, business…">
      <div className="space-y-4">
        <Field label="Nom du groupe">
          <TextInput placeholder="Mariage Grace & Jonas" value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Description">
          <TextInput placeholder="Cotisation pour la cérémonie." value={description} onChange={(e) => setDescription(e.target.value)} />
        </Field>
        <Field label="Icône">
          <div className="flex flex-wrap gap-2">
            {GROUP_ICONS.map((i) => (
              <button
                key={i}
                type="button"
                onClick={() => setIcon(i)}
                className={`press h-9 w-9 rounded-xl border text-base ${icon === i ? "border-brand-blue bg-accent" : "border-border"}`}
              >
                {i}
              </button>
            ))}
          </div>
        </Field>
        <Field label="Objectif">
          <TextInput inputMode="decimal" placeholder="1000" value={target} onChange={(e) => setTarget(e.target.value)} />
        </Field>
        <PrimaryButton
          disabled={!name.trim() || Number(target) <= 0}
          onClick={async () => {
            try {
              await onConfirm({ name: name.trim(), description: description.trim(), icon, target: Number(target), currency: "USD" });
              onOpenChange(false);
              toast.success("Groupe créé", { description: name.trim() });
            } catch (e) {
              toast.error(e instanceof Error ? e.message : "Création impossible");
            }
          }}
        >
          Créer le groupe
        </PrimaryButton>
      </div>
    </Modal>
  );
}

/* ---------------- Cotiser ---------------- */

export function ContributeModal({
  open,
  onOpenChange,
  group,
  accounts,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  group: Group | null;
  accounts: Account[];
  onConfirm: (groupId: string, amount: number, accountId: string, accountPin?: string, operationKey?: string) => void | Promise<void>;
}) {
  const available = accounts.filter((a) => !isLocked(a));
  const [accountId, setAccountId] = useState(available[0]?.id ?? "");
  const [accountPin, setAccountPin] = useState("");
  useEffect(() => setAccountPin(""), [open, accountId]);
  const needsAccountPin = !!accounts.find((a) => a.id === accountId)?.hasDedicatedPin;
  const accountPinReady = !needsAccountPin || /^\d{4}$/.test(accountPin);
  const [amount, setAmount, value] = useAmount(open);
  const [busy, setBusy] = useState(false);
  const [operationKey, setOperationKey] = useState(newOperationKey);
  useEffect(() => { if (open) { setOperationKey(newOperationKey()); setBusy(false); } }, [open]);
  useEffect(() => setAccountId(available[0]?.id ?? ""), [open]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Modal open={open} onOpenChange={onOpenChange} title={`Cotiser — ${group?.name ?? ""}`} subtitle="Votre part rejoint la cagnotte du groupe">
      <div className="space-y-4">
        <AccountSelect accounts={accounts} value={accountId} onChange={setAccountId} hideLocked />
        {needsAccountPin && <Field label="Code du sous-compte (4 chiffres)"><TextInput type="password" inputMode="numeric" maxLength={4} autoComplete="off" value={accountPin} onChange={(e) => setAccountPin(e.target.value.replace(/\D/g, ""))} /></Field>}
        <Field label="Montant">
          <TextInput inputMode="decimal" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </Field>
        <PrimaryButton
          color="brand-green"
          disabled={busy || !accountPinReady || !group || value <= 0 || !accountId}
          onClick={async () => {
            if (busy) return;
            setBusy(true);
            try {
              await onConfirm(group?.id ?? "", value, accountId, accountPin, operationKey);
              onOpenChange(false);
              toast.success("Cotisation enregistrée");
            } catch (e) {
              toast.error(e instanceof Error ? e.message : "Cotisation impossible");
            } finally { setBusy(false); }
          }}
        >
          Cotiser
        </PrimaryButton>
      </div>
    </Modal>
  );
}

/* ---------------- Inviter ---------------- */

export function InviteModal({
  open,
  onOpenChange,
  filaxId,
  onAddMember,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  filaxId: string;
  onAddMember?: (name: string) => void | Promise<void>;
}) {
  const [name, setName] = useState("");
  const link = buildAppInvitationLink(PUBLIC_SITE_ORIGIN);

  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Inviter" subtitle="Partagez FILAX et cotisez ensemble">
      <div className="space-y-4">
        <div className="rounded-xl bg-muted px-3 py-2.5 text-[0.72rem] text-muted-foreground break-all">{link}</div>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            className="press flex items-center justify-center gap-2 rounded-xl border border-border py-2.5 text-[0.75rem] font-semibold text-foreground"
            onClick={() => {
              navigator.clipboard?.writeText(link);
              toast.success("Lien copié");
            }}
          >
            <Copy className="h-4 w-4" /> Copier
          </button>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(`Rejoins-moi sur FILAX : ${link}`)}`}
            target="_blank"
            rel="noreferrer"
            className="press flex items-center justify-center gap-2 rounded-xl py-2.5 text-[0.75rem] font-semibold text-white"
            style={{ backgroundColor: accentVar("brand-green") }}
          >
            <Share2 className="h-4 w-4" /> WhatsApp
          </a>
        </div>
        {onAddMember && (
          <>
            <Field label="Ajouter un membre au groupe">
              <TextInput placeholder="Username ou ID FILAX (ex. FLX-1A2B3C4D)" value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <PrimaryButton
              disabled={!name.trim()}
              onClick={async () => {
                try {
                  await onAddMember(name.trim());
                  setName("");
                  onOpenChange(false);
                  toast.success("Membre ajouté");
                } catch (e) {
                  toast.error(e instanceof Error ? e.message : "Ajout impossible");
                }
              }}
            >
              Ajouter au groupe
            </PrimaryButton>
          </>
        )}
      </div>
    </Modal>
  );
}

/* ---------------- Objectifs ---------------- */

export function NewGoalModal({
  open,
  onOpenChange,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onConfirm: (g: { name: string; target: number; deadline: number; icon: string; currency: Currency }) => void | Promise<void>;
}) {
  const [name, setName] = useState("");
  const [target, setTarget] = useState("");
  const [date, setDate] = useState("");
  const [icon, setIcon] = useState("🏍️");

  useEffect(() => {
    if (!open) {
      setName("");
      setTarget("");
      setDate("");
    }
  }, [open]);

  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Nouvel objectif" subtitle="L'argent reste bloqué jusqu'à l'échéance">
      <div className="space-y-4">
        <Field label="Nom de l'objectif">
          <TextInput placeholder="Acheter une moto" value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Icône">
          <div className="flex flex-wrap gap-2">
            {ACCOUNT_ICONS.map((i) => (
              <button
                key={i}
                type="button"
                onClick={() => setIcon(i)}
                className={`press h-9 w-9 rounded-xl border text-base ${icon === i ? "border-brand-blue bg-accent" : "border-border"}`}
              >
                {i}
              </button>
            ))}
          </div>
        </Field>
        <Field label="Montant">
          <TextInput inputMode="decimal" placeholder="1500" value={target} onChange={(e) => setTarget(e.target.value)} />
        </Field>
        <Field label="Date d'échéance">
          <TextInput type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <PrimaryButton
          disabled={!name.trim() || Number(target) <= 0 || !date}
          onClick={async () => {
            try {
              await onConfirm({ name: name.trim(), target: Number(target), deadline: new Date(date).getTime(), icon, currency: "USD" });
            } catch (e) {
              toast.error("Objectif refusé", { description: (e as Error).message });
              return;
            }
            onOpenChange(false);
            toast.success("Objectif créé");
          }}
        >
          Créer l'objectif
        </PrimaryButton>
      </div>
    </Modal>
  );
}

export function FundGoalModal({
  open,
  onOpenChange,
  goal,
  accounts,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  goal: Goal | null;
  accounts: Account[];
  onConfirm: (goalId: string, amount: number, accountId: string, accountPin?: string, operationKey?: string) => void | Promise<void>;
}) {
  const available = accounts.filter((a) => !isLocked(a));
  const [accountId, setAccountId] = useState(available[0]?.id ?? "");
  const [accountPin, setAccountPin] = useState("");
  useEffect(() => setAccountPin(""), [open, accountId]);
  const needsAccountPin = !!accounts.find((a) => a.id === accountId)?.hasDedicatedPin;
  const accountPinReady = !needsAccountPin || /^\d{4}$/.test(accountPin);
  const [amount, setAmount, value] = useAmount(open);
  const [busy, setBusy] = useState(false);
  const [operationKey, setOperationKey] = useState(newOperationKey);
  useEffect(() => { if (open) { setOperationKey(newOperationKey()); setBusy(false); } }, [open]);
  useEffect(() => setAccountId(available[0]?.id ?? ""), [open]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Modal open={open} onOpenChange={onOpenChange} title={`Épargner — ${goal?.name ?? ""}`} subtitle="Dépôt vers votre épargne bloquée">
      <div className="space-y-4">
        <AccountSelect accounts={accounts} value={accountId} onChange={setAccountId} hideLocked />
        {needsAccountPin && <Field label="Code du sous-compte (4 chiffres)"><TextInput type="password" inputMode="numeric" maxLength={4} autoComplete="off" value={accountPin} onChange={(e) => setAccountPin(e.target.value.replace(/\D/g, ""))} /></Field>}
        <Field label="Montant">
          <TextInput inputMode="decimal" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </Field>
        <PrimaryButton
          color="brand-green"
          disabled={busy || !accountPinReady || !goal || value <= 0 || !accountId}
          onClick={async () => {
            if (busy) return;
            setBusy(true);
            try { await onConfirm(goal?.id ?? "", value, accountId, accountPin, operationKey); } catch (e) { toast.error("Épargne refusée", { description: (e as Error).message }); return; }
            finally { setBusy(false); }
            onOpenChange(false);
            toast.success("Épargne ajoutée");
          }}
        >
          Épargner
        </PrimaryButton>
      </div>
    </Modal>
  );
}
