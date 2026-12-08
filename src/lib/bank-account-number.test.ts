import { expect, test } from "vitest";
import { formatBankAccountNumber } from "./bank-account-number";

test("un numéro bancaire de 12 chiffres s'affiche en trois groupes", () => {
  expect(formatBankAccountNumber("123456789012")).toBe("1234 5678 9012");
});
test("sans numéro attribué par la banque, il reste masqué", () => {
  expect(formatBankAccountNumber(null)).toBe("•••• •••• ••••");
  expect(formatBankAccountNumber("12345")).toBe("•••• •••• ••••");
});
