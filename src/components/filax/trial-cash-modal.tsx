import { useEffect, useRef, useState } from "react";
import { ArrowLeft, CreditCard, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Modal, PrimaryButton, TextInput } from "./ui-kit";
import { formatMoney, isLocked, spendableBalance, type Account } from "@/lib/filax-store";
import { mobileOperators } from "@/lib/mobile-money-catalog";
import { trialAmountReady, trialMinimum, trialPinReady } from "@/lib/trial-cash-rules";
import { transactionFee } from "@/lib/transaction-review";
import { cardLabel, loadCards, luhnValid, recordTrialOp, saveCard, toSavedCard, validExpiry, type SavedCard, type TrialOperation } from "@/lib/trial-operations";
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
  const [remember, setRemember] = useState(true);
  const [receipt, setReceipt] = useState<TrialOperation | null>(null);
  const committed = useRef(false);
  useEffect(() => {
    if (!open) return;
    setFamily(null); setOperator(null); setPhone(ownPhone); setAmount(""); setPin(""); setStep("form"); setReceipt(null);
    const saved = loadCards(scope); setCards(saved); setCardId(saved[0]?.id ?? "new");
    setNumber(""); setHolder(""); setExpiry(""); committed.current = false;
  }, [open, account?.id, scope, country, ownPhone]);
  const operators = mobileOperators(country);
  const selectedOperator = operators.find((item) => item.id === operator);
  const selectedCard = cards.find((card) => card.id === cardId);
  const cardValid = !!selectedCard || (luhnValid(number) && holder.trim().length >= 2 && validExpiry(expiry));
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
    setReceipt(op); setPin(""); setNumber(""); setStep("receipt");
  };
  const label = kind === "withdraw" ? "Retrait" : "Dépôt";
  return <Modal open={open} onOpenChange={onOpenChange} title={`${label}${step === "receipt" ? " enregistré" : ""} · Essai`} subtitle={account?.name ?? "Compte indisponible"}>
    <div className="space-y-4">
      {step === "receipt" ? <><TrialHistory operations={receipt ? [receipt] : []} /><p className="text-xs text-muted-foreground">Aucun argent réel n’a bougé. Le solde du compte reste inchangé.</p><PrimaryButton onClick={() => onOpenChange(false)}>Terminer</PrimaryButton></> : step === "provider" ? <>
        <p className="font-semibold text-foreground">Autorisation {selectedOperator?.label} · Essai</p>
        <p className="text-sm text-muted-foreground">{phone} → {account?.name} · {formatMoney(value, account?.currency ?? "USD")}</p>
        <p className="text-xs text-muted-foreground">Opérateur non connecté. Ne saisissez jamais votre mot de passe Mobile Money dans FILAX.</p>
        <PrimaryButton color="brand-green" onClick={() => finish()}>Simuler l’autorisation</PrimaryButton>
        <Button variant="outline" className="w-full" onClick={() => finish("failed")}>Simuler un refus</Button>
        <Button variant="ghost" className="w-full" onClick={() => finish("cancelled")}>Annuler le dépôt</Button>
      </> : step === "review" ? <>
        <Button variant="ghost" onClick={() => { setStep("form"); setPin(""); }}><ArrowLeft /> Retour</Button>
        <dl className="space-y-2 text-sm text-foreground"><Field label="Compte concerné"><dd>{account?.name}</dd></Field><Field label={kind === "deposit" ? "Source du dépôt" : "Destination de mon retrait"}><dd className="break-words">{selectedOperator?.label ?? "Carte bancaire"} · {destination}</dd></Field><Field label="Montant"><dd>{formatMoney(value, account?.currency ?? "USD")}</dd></Field><Field label="Frais"><dd>{formatMoney(fee, account?.currency ?? "USD")}</dd></Field></dl>
        {kind === "withdraw" && <Field label="Code FILAX (4 chiffres) · Essai"><TextInput type="password" inputMode="numeric" autoComplete="off" maxLength={4} value={pin} onChange={(event) => setPin(event.target.value.replace(/\D/g, "").slice(0, 4))} /></Field>}
        <p className="text-xs text-muted-foreground">Simulation uniquement : aucun débit ni crédit réel{kind === "withdraw" ? ", aucune vérification du code bancaire" : ""}.</p>
        <PrimaryButton color={kind === "withdraw" ? "brand-red" : "brand-green"} disabled={!ready || (kind === "withdraw" && !trialPinReady(pin))} onClick={() => kind === "deposit" && family === "mobile" ? setStep("provider") : finish()}>Confirmer le {kind === "withdraw" ? "retrait" : "dépôt"} d’essai</PrimaryButton>
      </> : <>
        {!family ? <div className="grid grid-cols-2 gap-2"><Button variant="outline" className="h-20 flex-col" disabled={operators.length === 0} onClick={() => setFamily("mobile")}><Smartphone /> Mobile Money</Button><Button variant="outline" className="h-20 flex-col" onClick={() => setFamily("card")}><CreditCard /> Carte bancaire</Button>{operators.length === 0 && <p className="col-span-2 text-xs text-muted-foreground">Aucun réseau Mobile Money répertorié pour votre pays. Carte bancaire disponible en essai.</p>}</div> : <>
          <Button variant="ghost" onClick={() => { if (operator) setOperator(null); else setFamily(null); }}><ArrowLeft /> Changer de moyen</Button>
          {family === "mobile" && !operator ? <div className="grid gap-2">{operators.map((item) => <Button key={item.id} variant="outline" className="justify-start" onClick={() => setOperator(item.id)}>{item.label}</Button>)}</div> : <>
            <p className="font-semibold text-foreground">{selectedOperator?.label ?? "Carte bancaire / prépayée"}</p>
            {family === "mobile" ? <Field label={kind === "withdraw" ? "Numéro de destination de mon retrait" : "Mon numéro Mobile Money à débiter"}><TextInput type="tel" inputMode="tel" value={phone} onChange={(event) => setPhone(event.target.value)} /></Field> : <>
              {cards.length > 0 && <Field label="Ma carte"><select className="w-full rounded-lg border border-border bg-background p-2 text-foreground" value={cardId} onChange={(event) => setCardId(event.target.value)}>{cards.map((card) => <option key={card.id} value={card.id}>{cardLabel(card)}</option>)}<option value="new">Ajouter une carte</option></select></Field>}
              {cardId === "new" && <><Field label="Numéro de carte"><TextInput inputMode="numeric" autoComplete="off" value={number} onChange={(event) => setNumber(event.target.value.replace(/[^\d ]/g, "").slice(0, 23))} /></Field><Field label="Titulaire"><TextInput value={holder} onChange={(event) => setHolder(event.target.value)} /></Field><Field label="Expiration (MM/AA)"><TextInput value={expiry} maxLength={5} onChange={(event) => setExpiry(event.target.value)} /></Field><label className="flex items-center gap-2 text-sm text-foreground"><input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} /> Enregistrer cette carte</label><p className="text-xs text-muted-foreground">Seuls le type, les quatre derniers chiffres, le titulaire et l’expiration sont conservés. Aucun CVV.</p></>}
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
