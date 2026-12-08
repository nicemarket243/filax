import { describe, expect, it } from "vitest";
import { cardBrand, luhnValid, toSavedCard, trialSummary, validExpiry } from "./trial-operations";

describe("trial operations", () => {
  it("never keeps the full card number", () => {
    const c = toSavedCard("4111 1111 1111 4821", "Joëla", "12/29", "x");
    expect(c).toEqual({ id: "x", brand: "Visa", last4: "4821", holder: "Joëla", expiry: "12/29" });
    expect(JSON.stringify(c)).not.toContain("411111");
  });
  it("validates card numbers and expiry", () => {
    expect(luhnValid("4111111111111111")).toBe(true);
    expect(luhnValid("4111111111111112")).toBe(false);
    expect(cardBrand("5500000000000004")).toBe("Mastercard");
    expect(validExpiry("01/20", new Date(2026, 11, 8))).toBe(false);
    expect(validExpiry("12/26", new Date(2026, 11, 8))).toBe(true);
  });
  it("describes the destination", () => {
    expect(trialSummary({ channel: "mpesa", destination: "+243 81 000 0000" })).toContain("au numéro +243");
    expect(trialSummary({ channel: "carte", destination: "Visa •••• 4821" })).toContain("vers la carte Visa");
  });
});

describe("saisie de carte", () => {
  it("formate le numéro par groupes de quatre et l'expiration en MM/AA", async () => {
    const { formatCardNumber, formatExpiryInput } = await import("./trial-operations");
    expect(formatCardNumber("4111111111111111")).toBe("4111 1111 1111 1111");
    expect(formatExpiryInput("1229")).toBe("12/29");
    expect(formatExpiryInput("1")).toBe("1");
  });
  it("accepte un CVV de 3 ou 4 chiffres seulement", async () => {
    const { cvvValid } = await import("./trial-operations");
    expect(cvvValid("123")).toBe(true);
    expect(cvvValid("1234")).toBe(true);
    expect(cvvValid("12")).toBe(false);
    expect(cvvValid("12a")).toBe(false);
  });
});
