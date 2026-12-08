import { COUNTRY_CODES } from "./countries";
export interface MobileOperator { id: string; label: string }
// Afrimoney source: https://www.africell.com/story/afrimoney-launch-angola/ (DRC + Angola).
// Display catalog only: no provider integration or assertion of live availability.
const catalog: Record<string, MobileOperator[]> = {
  CD: [{ id: "mpesa", label: "M-Pesa" }, { id: "airtel", label: "Airtel Money" }, { id: "orange", label: "Orange Money" }, { id: "afrimoney", label: "Afrimoney" }],
  AO: [{ id: "afrimoney", label: "Afrimoney" }],
  CG: [{ id: "mtn", label: "MTN MoMo" }, { id: "airtel", label: "Airtel Money" }],
  KE: [{ id: "mpesa", label: "M-Pesa" }, { id: "airtel", label: "Airtel Money" }],
  TZ: [{ id: "mpesa", label: "M-Pesa" }, { id: "airtel", label: "Airtel Money" }, { id: "mixx", label: "Mixx by Yas" }],
  UG: [{ id: "mtn", label: "MTN MoMo" }, { id: "airtel", label: "Airtel Money" }],
  RW: [{ id: "mtn", label: "MTN MoMo" }, { id: "airtel", label: "Airtel Money" }],
  CM: [{ id: "mtn", label: "MTN MoMo" }, { id: "orange", label: "Orange Money" }],
  CI: [{ id: "orange", label: "Orange Money" }, { id: "mtn", label: "MTN MoMo" }, { id: "moov", label: "Moov Money" }, { id: "wave", label: "Wave" }],
  SN: [{ id: "orange", label: "Orange Money" }, { id: "wave", label: "Wave" }],
  GH: [{ id: "mtn", label: "MTN MoMo" }, { id: "telecel", label: "Telecel Cash" }],
  GA: [{ id: "airtel", label: "Airtel Money" }, { id: "moov", label: "Moov Money" }],
  ZM: [{ id: "airtel", label: "Airtel Money" }, { id: "mtn", label: "MTN MoMo" }],
  MZ: [{ id: "mpesa", label: "M-Pesa" }, { id: "emola", label: "e-Mola" }, { id: "mkesh", label: "mKesh" }],
  ET: [{ id: "telebirr", label: "telebirr" }, { id: "mpesa", label: "M-Pesa" }],
};
export function mobileOperators(country: string): MobileOperator[] {
  return COUNTRY_CODES.some((code) => code === country) ? catalog[country] ?? [] : [];
}
