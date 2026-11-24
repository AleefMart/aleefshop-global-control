/**
 * Business rules ported from the `mostofa-Adnan` Laravel Store ERP.
 * Pure functions so the future Laravel API can be checked against the same values.
 */

/** Courier: charge = base + weight × perKg; COD fee = cod × pct/100 (CourierShipmentController:200-219). */
export function courierQuote(i: { base: number; perKg: number; weightKg: number; cod: number; codPct: number }) {
  const delivery = i.base + Math.max(0, i.weightKg) * i.perKg;
  const codFee = Math.max(0, i.cod) * (i.codPct / 100);
  return { delivery, codFee, total: delivery + codFee };
}

/** Restaurant VAT: taxable = max(0, subtotal − discount + service); inclusive or exclusive. */
export function restaurantTotals(i: { subtotal: number; discount: number; service: number; vatPct: number; inclusive: boolean }) {
  const taxable = Math.max(0, i.subtotal - i.discount + i.service);
  const r = i.vatPct / 100;
  const vat = i.inclusive ? taxable - taxable / (1 + r) : taxable * r;
  const total = i.inclusive ? taxable : taxable + vat;
  return { taxable, vat: Math.round(vat * 100) / 100, total: Math.round(total * 100) / 100 };
}

/** Payroll: gross = basic + bonus + carry − deduction; due = gross − advance − paid (never below 0). */
export function salaryDue(i: { basic: number; bonus: number; carry: number; deduction: number; advance: number; paid: number }) {
  const gross = i.basic + i.bonus + i.carry - i.deduction;
  return { gross, due: Math.max(0, gross - i.advance - i.paid) };
}

/** Loyalty redemption at POS: customer, enabled, minimum, balance, and capped by sale value. */
export function redeemablePoints(i: { hasCustomer: boolean; enabled: boolean; minPoints: number; balance: number; requested: number; pointValue: number; saleTotal: number }) {
  if (!i.hasCustomer || !i.enabled) return { ok: false as const, reason: "disabled" };
  if (i.requested < i.minPoints) return { ok: false as const, reason: "below-minimum" };
  if (i.requested > i.balance) return { ok: false as const, reason: "insufficient" };
  const maxBySale = Math.floor(i.saleTotal / i.pointValue);
  const points = Math.min(i.requested, maxBySale);
  return { ok: true as const, points, value: points * i.pointValue };
}

/** Which business types may use a store-ERP feature family (storeConfigHelper:396-411). */
export const FEATURE_GATES: Record<string, string[] | "shared"> = {
  "general-pos": ["grocery", "restaurant", "b2b"],
  register: ["grocery", "restaurant", "b2b", "pharmacy"],
  "pharmacy-pos": ["pharmacy"],
  "restaurant-pos": ["restaurant"],
  courier: ["parcel"],
  ecommerce: ["ecommerce"],
  inventory: "shared",
  accounting: "shared",
  hr: "shared",
  reports: "shared",
};

export function featureAllowed(family: string, moduleId: string): boolean {
  const g = FEATURE_GATES[family];
  if (!g) return false;
  return g === "shared" || g.includes(moduleId);
}

/** Write actions need a write permission; a view permission alone never opens/closes a register (fixes CheckPermission bug). */
export function canMutate(perms: string[], required: string[]): boolean {
  return required.some((p) => !p.endsWith(".view") && perms.includes(p));
}
