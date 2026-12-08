// Trial-phase operations: purely visual, stored on this device only.
// Never calls financial RPCs, never changes a balance, never stores a full card number or CVV.
export type CardBrand = "Visa" | "Mastercard" | "Carte";
export interface SavedCard { id: string; brand: CardBrand; last4: string; holder: string; expiry: string }
export interface TrialOperation {
  id: string; kind: "withdraw" | "deposit" | "transfer"; createdAt: string; amount: number; fee: number; currency: string;
  accountId: string; accountName: string; channel: string; channelLabel?: string; destination: string; summary: string; status?: "confirmed" | "failed" | "pending" | "cancelled";
}

export function onlyDigits(v: string) { return v.replace(/\D/g, ""); }
export function cardBrand(num: string): CardBrand {
  const d = onlyDigits(num);
  if (/^4/.test(d)) return "Visa";
  if (/^(5[1-5]|2[2-7])/.test(d)) return "Mastercard";
  return "Carte";
}
export function luhnValid(num: string): boolean {
  const d = onlyDigits(num);
  if (d.length < 13 || d.length > 19) return false;
  let sum = 0;
  for (let i = 0; i < d.length; i++) {
    let n = Number(d[d.length - 1 - i]);
    if (i % 2 === 1) { n *= 2; if (n > 9) n -= 9; }
    sum += n;
  }
  return sum % 10 === 0;
}
export function validExpiry(v: string, now = new Date()): boolean {
  const m = /^(\d{2})\/(\d{2})$/.exec(v.trim());
  if (!m) return false;
  const month = Number(m[1]), year = 2000 + Number(m[2]);
  if (month < 1 || month > 12) return false;
  return year > now.getFullYear() || (year === now.getFullYear() && month >= now.getMonth() + 1);
}
/** CVV is checked in memory only; it is never saved, recorded or sent anywhere. */
export function cvvValid(v: string): boolean { return /^\d{3,4}$/.test(v); }
export function formatCardNumber(v: string): string { return onlyDigits(v).slice(0, 19).replace(/(\d{4})(?=\d)/g, "$1 "); }
export function formatExpiryInput(v: string): string {
  const d = onlyDigits(v).slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
}
/** Keeps only brand + last 4 digits: the full number is discarded. */
export function toSavedCard(num: string, holder: string, expiry: string, id: string = crypto.randomUUID()): SavedCard {
  const d = onlyDigits(num);
  return { id, brand: cardBrand(d), last4: d.slice(-4), holder: holder.trim(), expiry: expiry.trim() };
}
export function cardLabel(c: Pick<SavedCard, "brand" | "last4">) { return `${c.brand} •••• ${c.last4}`; }

export function trialSummary(op: Pick<TrialOperation, "channel" | "destination"> & { kind?: TrialOperation["kind"] }) {
  if (op.kind === "deposit") return `Dépôt depuis ${op.destination}`;
  if (op.kind === "transfer") return `Envoyé à un client FILAX : ${op.destination}`;
  return op.channel === "carte"
    ? `Vous avez envoyé de l'argent vers la carte ${op.destination}`
    : `Vous avez envoyé de l'argent au numéro ${op.destination}`;
}

const key = (scope: string, kind: string) => `filax-trial-${kind}:${scope}`;
function read<T>(k: string): T[] {
  if (typeof window === "undefined") return [];
  try { const v = JSON.parse(localStorage.getItem(k) ?? "[]"); return Array.isArray(v) ? v : []; } catch { return []; }
}
export function loadCards(scope: string) { return read<SavedCard>(key(scope, "cards")); }
export function saveCard(scope: string, card: SavedCard) {
  const list = [card, ...loadCards(scope).filter((c) => !(c.last4 === card.last4 && c.brand === card.brand))];
  localStorage.setItem(key(scope, "cards"), JSON.stringify(list));
  return list;
}
export function removeCard(scope: string, id: string) {
  const list = loadCards(scope).filter((c) => c.id !== id);
  localStorage.setItem(key(scope, "cards"), JSON.stringify(list));
  return list;
}
export function loadTrialOps(scope: string) { return read<TrialOperation>(key(scope, "ops")); }
export function trialOpsForAccount(ops: TrialOperation[], accountId: string) {
  // Old receipts have no stable account ID; never guess their owner from the name.
  return ops.filter((op) => op.accountId === accountId);
}
export function recordTrialOp(scope: string, op: Omit<TrialOperation, "id" | "createdAt" | "summary">) {
  const full: TrialOperation = { ...op, id: crypto.randomUUID(), createdAt: new Date().toISOString(), summary: trialSummary(op) };
  localStorage.setItem(key(scope, "ops"), JSON.stringify([full, ...loadTrialOps(scope)]));
  window.dispatchEvent(new Event("filax-trial-updated"));
  return full;
}

export function trialAccountStats(ops: TrialOperation[], accountId: string, since = 0, now = Date.now()) {
  const list = trialOpsForAccount(ops, accountId).filter((op) => Date.parse(op.createdAt) >= since && Date.parse(op.createdAt) <= now);
  const confirmed = list.filter((op) => !op.status || op.status === "confirmed");
  const incoming = confirmed.filter((op) => op.kind === "deposit").reduce((sum, op) => sum + op.amount, 0);
  const outgoing = confirmed.filter((op) => op.kind !== "deposit").reduce((sum, op) => sum + op.amount, 0);
  const fees = confirmed.reduce((sum, op) => sum + op.fee, 0);
  return { list, incoming, outgoing, fees, failed: list.filter((op) => op.status === "failed").length };
}
