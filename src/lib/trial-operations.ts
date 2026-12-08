// Trial-phase operations: purely visual, stored on this device only.
// Never calls financial RPCs, never changes a balance, never stores a full card number or CVV.
export type CardBrand = "Visa" | "Mastercard" | "Carte";
export interface SavedCard { id: string; brand: CardBrand; last4: string; holder: string; expiry: string }
export interface TrialOperation {
  id: string; kind: "withdraw"; createdAt: string; amount: number; fee: number; currency: string;
  accountName: string; channel: string; destination: string; summary: string;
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
/** Keeps only brand + last 4 digits: the full number is discarded. */
export function toSavedCard(num: string, holder: string, expiry: string, id: string = crypto.randomUUID()): SavedCard {
  const d = onlyDigits(num);
  return { id, brand: cardBrand(d), last4: d.slice(-4), holder: holder.trim(), expiry: expiry.trim() };
}
export function cardLabel(c: Pick<SavedCard, "brand" | "last4">) { return `${c.brand} •••• ${c.last4}`; }

export function trialSummary(op: Pick<TrialOperation, "channel" | "destination">) {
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
export function recordTrialOp(scope: string, op: Omit<TrialOperation, "id" | "createdAt" | "summary">) {
  const full: TrialOperation = { ...op, id: crypto.randomUUID(), createdAt: new Date().toISOString(), summary: trialSummary(op) };
  localStorage.setItem(key(scope, "ops"), JSON.stringify([full, ...loadTrialOps(scope)].slice(0, 100)));
  return full;
}
