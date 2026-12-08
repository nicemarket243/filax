import { expect, it } from "vitest";
import { trialAmountReady, trialPinReady } from "./trial-cash-rules";
it("requires exactly four digits for the trial withdrawal confirmation", () => {
  expect(trialPinReady("1234")).toBe(true);
  expect(trialPinReady("123")).toBe(false);
  expect(trialPinReady("abcd")).toBe(false);
  expect(trialPinReady("12345")).toBe(false);
});
it("never authorizes an amount and fee beyond this account's available balance", () => {
  expect(trialAmountReady("withdraw", 100, 1, 100, false, 2)).toBe(false);
  expect(trialAmountReady("withdraw", 99, 1, 100, false, 2)).toBe(true);
  expect(trialAmountReady("withdraw", 99, 1, 100, true, 2)).toBe(false);
  expect(trialAmountReady("withdraw", NaN, 1, 100, false, 2)).toBe(false);
});
