import { describe, expect, it } from "vitest";
import { forAccount } from "./account-context";
import { trialOpsForAccount, trialAccountStats, type TrialOperation } from "./trial-operations";
import { mobileOperators } from "./mobile-money-catalog";
const op = (accountId: string): TrialOperation => ({ id: accountId, accountId, accountName: "Compte", kind: "withdraw", amount: 10, fee: 0.5, currency: "USD", channel: "mpesa", destination: "+243810000000", summary: "Essai", createdAt: "2026-12-08T13:32:00Z" });
describe("isolated account journeys", () => {
  it("keeps withdrawals on the marriage account, not the main account", () => {
    const ops = [op("main"), op("marriage"), op("business")];
    expect(trialOpsForAccount(ops, "marriage").map((item) => item.accountId)).toEqual(["marriage"]);
    expect(trialOpsForAccount(ops, "main")).toHaveLength(1);
  });
  it("isolates history, analysis and goals by stable ID", () => {
    const rows = [{ accountId: "main", amount: 50 }, { accountId: "family", amount: 75 }];
    expect(forAccount(rows, "family")).toEqual([{ accountId: "family", amount: 75 }]);
    expect(forAccount(rows, undefined)).toEqual([]);
  });
  it("does not attach legacy receipts without an account ID", () => {
    expect(trialOpsForAccount([{ ...op(""), accountName: "Compte Principal USD" }], "main")).toEqual([]);
  });
  it("offers Congo networks and no Mobile Money in Canada", () => {
    expect(mobileOperators("CD").map((item) => item.id)).toEqual(["mpesa", "airtel", "orange", "afrimoney"]);
    expect(mobileOperators("AO").map((item) => item.id)).toEqual(["afrimoney"]);
    expect(mobileOperators("CA")).toEqual([]);
    expect(mobileOperators("SL")).toEqual([]);
  });
});

it("counts confirmed trials only and never merges another account's totals", () => {
  const ops: TrialOperation[] = [{ ...op("marriage"), kind: "deposit", amount: 100, fee: 1, status: "confirmed" }, { ...op("marriage"), amount: 10, fee: 0.1, status: "confirmed" }, { ...op("marriage"), kind: "deposit", amount: 999, status: "failed" }, { ...op("main"), kind: "deposit", amount: 1000, status: "confirmed" }];
  const stats = trialAccountStats(ops, "marriage", 0, Date.parse("2026-12-08T14:00:00Z"));
  expect(stats.incoming).toBe(100);
  expect(stats.outgoing).toBe(10);
  expect(stats.fees).toBe(1.1);
  expect(stats.failed).toBe(1);
  expect(trialAccountStats(ops, "marriage", Date.parse("2026-12-08T13:33:00Z"), Date.parse("2026-12-08T14:00:00Z")).list).toEqual([]);
});
