import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRightLeft, ChevronRight, CreditCard, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Modal, PrimaryButton, TextInput } from "./ui-kit";
import { formatMoney, isLocked, spendableBalance, type Account } from "@/lib/filax-store";
import { mobileOperators } from "@/lib/mobile-money-catalog";
import { trialAmountReady, trialMinimum, trialPinReady } from "@/lib/trial-cash-rules";
import { transactionFee } from "@/lib/transaction-review";
import { CardEntry, OperatorBadge, OperatorRow, SavedCardTile } from "./payment-method-ui";
import { cardLabel, cvvValid, loadCards, luhnValid, recordTrialOp, saveCard, toSavedCard, validExpiry, type SavedCard, type TrialOperation } from "@/lib/trial-operations";
import { TrialHistory } from "./trial-history";

export function TrialCashModal({ open, onOpenChange, account, kind, scope, country, phone: ownPhone }: {
  open: boolean; onOpenChange: (open: boolean) => void; account: Account | undefined;
  kind: "deposit" | "withdraw"; scope: string; country: string; phone: string;
}) {
  const [family, setFamily] = useState<"mobile" | "card" | null>(null);
  const [operator, setOperator] = useState<string | null>(null);
  const [phone, setPhone] = useState("");
  const [amount, setAmount] = useState("");
  const [step, setStep] = useState<"form" | "review" | "provider" | "receipt">("form");
  const [pin, setPin] = useState("");
  const [cards, setCards] = useState<SavedCard[]>([]);
  const [cardId, setCardId] = useState("new");
  const [number, setNumber] = useState("");
  const [holder, setHolder] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const [remember, setRemember] = useState(true);
  const [receipt, setReceipt] = useState<TrialOperation | null>(null);
  const committed = useRef(false);
  useEffect(() => {
    if (!open) return;
    setFamily(null); setOperator(null); setPhone(ownPhone); setAmount(""); setPin(""); setStep("form"); setReceipt(null);
    const saved = loadCards(scope); setCards(saved); setCardId(saved[0]?.id ?? "new");
    setNumber(""); setHolder(""); setExpiry(""); setCvv(""); committed.current = false;
  }, [open, account?.id, scope, country, ownPhone]);
  const operators = mobileOperators(country);
  const selectedOperator = operators.find((item) => item.id === operator);
  const selectedCard = cards.find((card) => card.id === cardId);
  const cardValid = !!selectedCard || (luhnValid(number) && holder.trim().length >= 2 && validExpiry(expiry) && cvvValid(cvv));
  const destination = family === "card" ? selectedCard ? cardLabel(selectedCard) : cardValid ? cardLabel(toSavedCard(number, holder, expiry, "preview")) : "" : phone.trim();
  const value = Number(amount.replace(",", "."));
  const fee = transactionFee(value);
  const enough = !!account && !isLocked(account) && value + fee <= spendableBalance(account);
  const minimum = trialMinimum(kind, family === "card" ? "carte" : operator ?? "", account?.currency ?? "USD");
  const ready = !!account && trialAmountReady(kind, value, fee, spendableBalance(account), isLocked(account), minimum) && (family === "card" ? cardValid : !!selectedOperator && /^\+?[\d\s()-]{7,20}$/.test(phone));
  const finish = (status: "confirmed" | "failed" | "cancelled" = "confirmed") => {
    if (!ready || !account || committed.current || (kind === "withdraw" && !trialPinReady(pin))) return;
    committed.current = true;
    if (family === "card" && cardId === "new" && remember && status === "confirmed") saveCard(scope, toSavedCard(number, holder, expiry));
    const op = recordTrialOp(scope, { kind, accountId: account.id, accountName: account.name, currency: account.currency, amount: value,
      fee: status === "confirmed" ? fee : 0, destination, channel: family === "card" ? "carte" : operator ?? "", channelLabel: selectedOperator?.label ?? "Carte bancaire", status });
    setReceipt(op); setPin(""); setNumber(""); setCvv(""); setStep("receipt");
  };
  const label = kind === "withdraw" ? "Retrait" : "Dépôt";
  return <Modal open={open} onOpenChange={onOpenChange} centered title={`${label}${step === "receipt" ? " enregistré" : ""}`} subtitle={account?.name ?? "Compte indisponible"}>
    <div className="space-y-4">
      {step === "receipt" ? <><TrialHistory operations={receipt ? [receipt] : []} /><p className="text-xs text-muted-foreground">Aucun argent réel n’a bougé. Le solde du compte reste inchangé.</p><PrimaryButton onClick={() => onOpenChange(false)}>Terminer</PrimaryButton></> : step === "provider" ? <>
        <p className="flex items-center gap-2 font-semibold text-foreground">{operator && <OperatorBadge id={operator} />}Autorisation {selectedOperator?.label}</p>
        <p className="text-sm text-muted-foreground">{phone} → {account?.name} · {formatMoney(value, account?.currency ?? "USD")}</p>
        <p className="text-xs text-muted-foreground">Opérateur non connecté. Ne saisissez jamais votre mot de passe Mobile Money dans FILAX.</p>
        <PrimaryButton color="brand-green" onClick={() => finish()}>Simuler l’autorisation</PrimaryButton>
        <Button variant="outline" className="w-full" onClick={() => finish("failed")}>Simuler un refus</Button>
        <Button variant="ghost" className="w-full" onClick={() => finish("cancelled")}>Annuler le dépôt</Button>
      </> : step === "review" ? <>
        <Button variant="ghost" onClick={() => { setStep("form"); setPin(""); }}><ArrowLeft /> Retour</Button>
        <dl className="space-y-2 text-sm text-foreground"><Field label="Compte concerné"><dd>{account?.name}</dd></Field><Field label={kind === "deposit" ? "Source du dépôt" : "Destination de mon retrait"}><dd className="break-words">{selectedOperator?.label ?? "Carte bancaire"} · {destination}</dd></Field><Field label="Montant"><dd>{formatMoney(value, account?.currency ?? "USD")}</dd></Field><Field label="Frais"><dd>{formatMoney(fee, account?.currency ?? "USD")}</dd></Field></dl>
        {kind === "withdraw" && <Field label="Code FILAX (4 chiffres)"><TextInput type="password" inputMode="numeric" autoComplete="off" maxLength={4} value={pin} onChange={(event) => setPin(event.target.value.replace(/\D/g, "").slice(0, 4))} /></Field>}
        <p className="text-xs text-muted-foreground">Simulation uniquement : aucun débit ni crédit réel{kind === "withdraw" ? ", aucune vérification du code bancaire" : ""}.</p>
        <PrimaryButton color={kind === "withdraw" ? "brand-red" : "brand-green"} disabled={!ready || (kind === "withdraw" && !trialPinReady(pin))} onClick={() => kind === "deposit" && family === "mobile" ? setStep("provider") : finish()}>Confirmer le {kind === "withdraw" ? "retrait" : "dépôt"}</PrimaryButton>
      </> : <>
        {!family ? <div className="grid gap-2.5">
          <p className="text-center text-xs text-muted-foreground">{kind === "withdraw" ? "Où voulez-vous recevoir votre argent ?" : "D’où vient votre argent ?"}</p>
          <MethodTile icon={<ArrowRightLeft className="size-5" />} title="Mobile Money" hint={operators.length ? operators.map((item) => item.label).join(" · ") : "Aucun réseau répertorié pour votre pays"} disabled={operators.length === 0} onClick={() => setFamily("mobile")} />
          <MethodTile icon={<CreditCard className="size-5" />} title="Carte bancaire" hint="Visa · Mastercard · carte prépayée" onClick={() => setFamily("card")} />
        </div> : <>
          <Button variant="ghost" size="sm" className="-ml-2" onClick={() => { if (operator) setOperator(null); else setFamily(null); }}><ArrowLeft /> Changer de moyen</Button>
          {family === "mobile" && !operator ? <div className="grid gap-2">{operators.map((item) => <OperatorRow key={item.id} id={item.id} label={item.label} onClick={() => setOperator(item.id)} />)}</div> : <>
            {family === "mobile" && selectedOperator ? <OperatorRow id={selectedOperator.id} label={selectedOperator.label} selected onClick={() => setOperator(null)} /> : null}
            {family === "mobile" ? <Field label={kind === "withdraw" ? "Numéro de destination de mon retrait" : "Mon numéro Mobile Money à débiter"}><TextInput type="tel" inputMode="tel" value={phone} onChange={(event) => setPhone(event.target.value)} /></Field> : <>
              {cards.length > 0 && <div className="grid gap-2">{cards.map((card) => <SavedCardTile key={card.id} card={card} selected={cardId === card.id} onClick={() => setCardId(card.id)} />)}
                <button type="button" onClick={() => setCardId("new")} className={`press flex items-center gap-2 rounded-2xl border border-dashed px-3 py-2.5 text-sm font-semibold ${cardId === "new" ? "border-brand-blue text-brand-blue" : "border-border text-muted-foreground"}`}><Plus className="size-4" /> Ajouter une carte</button></div>}
              {cardId === "new" && <><CardEntry number={number} expiry={expiry} cvv={cvv} holder={holder} onNumber={setNumber} onExpiry={setExpiry} onCvv={setCvv} onHolder={setHolder} />
                <label className="flex items-center gap-2 text-sm text-foreground"><input type="checkbox" className="size-4 accent-[var(--brand-blue)]" checked={remember} onChange={(event) => setRemember(event.target.checked)} /> Enregistrer cette carte</label>
                <p className="text-[0.7rem] text-muted-foreground">FILAX ne conserve que le type de carte, les 4 derniers chiffres, le titulaire et l’expiration. Le CVV n’est jamais enregistré.</p></>}
            </>}
            <Field label="Montant"><TextInput inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0.00" /></Field>
            {minimum !== null && value > 0 && value < minimum && <p role="alert" className="text-xs text-brand-red">Montant minimum : {formatMoney(minimum, account?.currency ?? "USD")}</p>}
            {kind === "withdraw" && value > 0 && !enough && <p role="alert" className="text-xs text-brand-red">Montant et frais supérieurs au solde disponible, ou compte bloqué.</p>}
            <PrimaryButton disabled={!ready} onClick={() => setStep("review")}>Continuer</PrimaryButton>
          </>}
        </>}
      </>}
    </div>
  </Modal>;
}

function MethodTile({ icon, title, hint, disabled, onClick }: { icon: ReactNode; title: string; hint: string; disabled?: boolean; onClick: () => void }) {
  return <button type="button" disabled={disabled} onClick={onClick}
    className="press grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-border bg-card px-3.5 py-3 text-left disabled:opacity-50">
    <span className="flex size-10 items-center justify-center rounded-xl bg-brand-blue/12 text-brand-blue">{icon}</span>
    <span className="min-w-0"><span className="block text-sm font-semibold text-foreground">{title}</span><span className="block truncate text-[0.7rem] text-muted-foreground">{hint}</span></span>
    <ChevronRight className="size-4 text-muted-foreground" />
  </button>;
}
