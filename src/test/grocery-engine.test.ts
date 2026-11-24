import { describe, expect, it } from "vitest";
import {
  bestPromoDiscount, cartTotals, discountAllowed, earnPoints, fefoAllocate, nextStatus, poStatus, redeem, registerVariance, settle,
  type Batch, type Product, type Promo,
} from "@/lib/grocery/engine";

const today = "2026-11-24";
const rice: Product = { id: "rice", sku: "R1", barcode: "1", name: "Rice", category: "Staples", brand: "X", unit: "kg", price: 100, cost: 80, mrp: 110, vatPct: 5, vatInclusive: false, reorder: 5, weighable: true, active: true };
const milk: Product = { ...rice, id: "milk", category: "Dairy", price: 50, vatPct: 0 };
const batches: Batch[] = [
  { id: "b-late", productId: "rice", qty: 10, cost: 80, expiry: "2027-06-01", received: today },
  { id: "b-soon", productId: "rice", qty: 3, cost: 75, expiry: "2026-12-01", received: today },
  { id: "b-old", productId: "rice", qty: 50, cost: 70, expiry: "2026-11-01", received: today },
];

describe("grocery engine", () => {
  it("FEFO takes the earliest non-expired batch first and never sells expired stock", () => {
    expect(fefoAllocate(batches, "rice", 5, today)).toEqual([{ batchId: "b-soon", qty: 3, cost: 75 }, { batchId: "b-late", qty: 2, cost: 80 }]);
    expect(() => fefoAllocate(batches, "rice", 14, today)).toThrow("insufficient-stock");
  });
  it("buy 2 get 1 gives one free item per 3", () => {
    const p: Promo = { id: "p", name: "B2G1", kind: "bogo", value: 0, buy: 2, get: 1, scope: "category", target: "Dairy", from: "2026-01-01", to: "2026-12-31", active: true };
    expect(bestPromoDiscount(milk, 6, [p], today).discount).toBe(100);
  });
  it("exclusive VAT 5% is added on top", () => {
    const t = cartTotals([{ productId: "rice", qty: 2, discount: 0 }], [rice], [], today);
    expect(t.vat).toBe(10);
    expect(t.total).toBe(210);
  });
  it("cashier may give at most 5% discount", () => {
    expect(discountAllowed("cashier", 1000, 50)).toBe(true);
    expect(discountAllowed("cashier", 1000, 51)).toBe(false);
  });
  it("100 points = 1 unit; redemption capped by balance", () => {
    expect(redeem(1000, 500, 300)).toEqual({ points: 500, value: 5 });
    expect(() => redeem(400, 500, 300)).toThrow("insufficient-points");
    expect(earnPoints(500, 1)).toBe(500);
  });
  it("split payment: only cash returns change; credit limited", () => {
    expect(settle(210, [{ method: "card", amount: 110 }, { method: "cash", amount: 200 }]).change).toBe(100);
    expect(() => settle(210, [{ method: "card", amount: 300 }])).toThrow("non-cash-overpay");
    expect(() => settle(100, [{ method: "credit", amount: 100 }], { id: "c", name: "", phone: "", points: 0, credit: 950, creditLimit: 1000 })).toThrow("credit-limit");
  });
  it("register variance and PO / order status", () => {
    expect(registerVariance(1000, 5000, 200, 5790)).toEqual({ expected: 5800, variance: -10 });
    expect(poStatus([{ productId: "a", qty: 10, received: 4, cost: 1 }], "ordered")).toBe("partial");
    expect(nextStatus("packed")).toBe("out_for_delivery");
  });
});
