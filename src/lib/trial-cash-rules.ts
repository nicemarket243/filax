export function trialPinReady(pin: string) { return /^\d{4}$/.test(pin); }
export function trialAmountReady(kind: "deposit" | "withdraw", amount: number, fee: number, available: number, locked: boolean, minimum: number | null) {
  return Number.isFinite(amount) && amount > 0 && Number.isFinite(fee) && fee >= 0 && (minimum === null || amount >= minimum) &&
    (kind === "deposit" || (!locked && amount + fee <= available));
}
export function trialMinimum(kind: "deposit" | "withdraw", channel: string, currency: string) {
  if (channel === "carte") return currency === "CDF" ? null : kind === "deposit" ? 2 : 10;
  if (currency === "CDF") return kind === "deposit" ? 2500 : 3500;
  return kind === "deposit" ? 1 : 2;
}
