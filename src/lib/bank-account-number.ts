/** Affiche le numéro bancaire à 12 chiffres par groupes de 4 ; masqué tant que la banque ne l'a pas attribué. */
export function formatBankAccountNumber(value: string | null | undefined): string {
  const digits = (value ?? "").replace(/\D/g, "");
  if (digits.length !== 12) return "•••• •••• ••••";
  return digits.replace(/(\d{4})(?=\d)/g, "$1 ");
}
