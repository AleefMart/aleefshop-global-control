import { describe, expect, it } from "vitest";
import { canMutate, courierQuote, featureAllowed, redeemablePoints, restaurantTotals, salaryDue } from "@/lib/admin/erp-rules";

describe("ERP rules from mostofa-Adnan", () => {
  it("courier quote = base + kg×rate, COD fee %", () => {
    expect(courierQuote({ base: 60, perKg: 20, weightKg: 3, cod: 1000, codPct: 1 })).toEqual({ delivery: 120, codFee: 10, total: 130 });
  });
  it("restaurant exclusive VAT on subtotal − discount + service", () => {
    expect(restaurantTotals({ subtotal: 1000, discount: 100, service: 100, vatPct: 5, inclusive: false })).toEqual({ taxable: 1000, vat: 50, total: 1050 });
  });
  it("restaurant inclusive VAT keeps total", () => {
    expect(restaurantTotals({ subtotal: 105, discount: 0, service: 0, vatPct: 5, inclusive: true }).total).toBe(105);
  });
  it("salary due subtracts advance and paid", () => {
    expect(salaryDue({ basic: 20000, bonus: 2000, carry: 0, deduction: 500, advance: 3000, paid: 10000 })).toEqual({ gross: 21500, due: 8500 });
  });
  it("points capped by sale value", () => {
    expect(redeemablePoints({ hasCustomer: true, enabled: true, minPoints: 100, balance: 5000, requested: 5000, pointValue: 0.1, saleTotal: 200 })).toEqual({ ok: true, points: 2000, value: 200 });
  });
  it("points below minimum rejected", () => {
    expect(redeemablePoints({ hasCustomer: true, enabled: true, minPoints: 100, balance: 50, requested: 50, pointValue: 1, saleTotal: 999 }).ok).toBe(false);
  });
  it("pharmacy POS only for pharmacy", () => {
    expect(featureAllowed("pharmacy-pos", "grocery")).toBe(false);
    expect(featureAllowed("pharmacy-pos", "pharmacy")).toBe(true);
  });
  it("sales.view cannot open a register", () => {
    expect(canMutate(["sales.view"], ["sales.view", "sales.manage"])).toBe(false);
    expect(canMutate(["sales.manage"], ["sales.view", "sales.manage"])).toBe(true);
  });
});
