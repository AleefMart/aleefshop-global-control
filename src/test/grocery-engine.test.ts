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

import { canDeleteRegister, deliveryCharge, exchangeBalance, nextDelivery, pointsToReverse, returnableQty, returnLineValue, sessionSummary } from "@/lib/grocery/engine";
import { checkout, openSession, processReturn, seed } from "@/lib/grocery/store";

describe("POS returns, delivery and registers", () => {
  it("partial return uses paid price and cannot exceed what is left", () => {
    expect(returnableQty(3, 1)).toBe(2);
    expect(returnLineValue(300, 3, 1)).toBe(100);
    expect(() => returnLineValue(300, 3, 4)).toThrow("exceeds-returnable");
  });
  it("points reversal is proportional; exchange balance sign", () => {
    expect(pointsToReverse(500, 1000, 250)).toBe(125);
    expect(exchangeBalance(300, 100)).toBe(200);
    expect(exchangeBalance(50, 100)).toBe(-50);
  });
  it("delivery charge by distance tier; beyond coverage refused", () => {
    const t = [{ from: 0, to: 3, charge: 40 }, { from: 3, to: 8, charge: 80 }];
    expect(deliveryCharge(2, t)).toBe(40);
    expect(deliveryCharge(5, t)).toBe(80);
    expect(() => deliveryCharge(20, t)).toThrow("out-of-coverage");
    expect(nextDelivery("pending")).toBe("assigned");
    expect(nextDelivery("delivered")).toBeNull();
  });
  it("only unused registers can be deleted; session summary by method", () => {
    expect(canDeleteRegister(false, 0)).toBe(true);
    expect(canDeleteRegister(false, 2)).toBe(false);
    expect(sessionSummary([{ total: 100, pays: [{ method: "cash", amount: 60 }, { method: "card", amount: 40 }] }]).by).toEqual({ cash: 60, card: 40 });
  });
  it("invoice return twice cannot exceed sold qty; direct return needs manager PIN", () => {
    let s = openSession(seed(), "reg1", 500);
    const r = checkout(s, [{ productId: "soap-100", qty: 3, discount: 0 }], { cartDiscount: 0, pays: [{ method: "cash", amount: 500 }], pointsRequested: 0 });
    s = r.state;
    s = processReturn(s, { saleId: r.sale.id, items: [{ productId: "soap-100", qty: 2 }], exchange: [], mode: "cash" }).state;
    expect(() => processReturn(s, { saleId: r.sale.id, items: [{ productId: "soap-100", qty: 2 }], exchange: [], mode: "cash" })).toThrow("exceeds-returnable");
    expect(() => processReturn(s, { items: [{ productId: "soap-100", qty: 1 }], exchange: [], mode: "wallet", customerId: "c1", managerPin: "0000" })).toThrow("manager-pin-required");
    const d = processReturn(s, { items: [{ productId: "soap-100", qty: 1 }], exchange: [], mode: "wallet", customerId: "c1", managerPin: "1234" });
    expect(d.state.customers.find((c) => c.id === "c1")?.wallet).toBe(65);
  });
});

import { bundleStock, canCashOut, canVoid, creditRemainder, expectedCash, tierPrice } from "@/lib/grocery/engine";
import { cashMove, voidSale } from "@/lib/grocery/store";

describe("POS parity: tiers, bundles, cash in/out, void, credit sale", () => {
  it("wholesale tier picks the highest reached min qty", () => {
    const t = [{ minQty: 10, price: 75 }, { minQty: 25, price: 73 }];
    expect(tierPrice(78, t, 9)).toBe(78);
    expect(tierPrice(78, t, 10)).toBe(75);
    expect(tierPrice(78, t, 30)).toBe(73);
  });
  it("bundle stock is limited by the scarcest component", () => {
    const b = { id: "b", code: "", barcode: "", name: "", price: 0, active: true, items: [{ productId: "a", qty: 2 }, { productId: "c", qty: 1 }] };
    expect(bundleStock(b, (id) => (id === "a" ? 5 : 10))).toBe(2);
  });
  it("drawer cash includes cash in/out; cash out cannot exceed drawer", () => {
    expect(expectedCash(1000, 500, 100, 200, 300)).toBe(1300);
    expect(canCashOut(1300, 1301)).toBe(false);
    expect(creditRemainder(500, 200)).toBe(300);
  });
  it("void restores stock and only works in the same open session", () => {
    let s = openSession(seed(), "reg1", 500);
    const before = s.batches.find((b) => b.id === "soap-100-A")!.qty;
    const r = checkout(s, [{ productId: "soap-100", qty: 2, discount: 0 }], { cartDiscount: 0, pays: [{ method: "cash", amount: 200 }], pointsRequested: 0 });
    expect(canVoid(r.sale, "other")).toBe(false);
    s = voidSale(r.state, r.sale.id);
    expect(s.batches.find((b) => b.id === "soap-100-A")!.qty).toBe(before);
    expect(s.register.cashSales).toBe(0);
    expect(() => cashMove(s, "out", 600, "bank", 500)).toThrow("not-enough-cash-in-drawer");
  });
  it("credit sale needs a customer and puts the rest on due", () => {
    const s = openSession(seed(), "reg1", 0);
    expect(() => checkout(s, [{ productId: "soap-100", qty: 1, discount: 0 }], { cartDiscount: 0, pays: [], pointsRequested: 0, creditSale: true })).toThrow("credit-sale-needs-customer");
    const r = checkout(s, [{ productId: "soap-100", qty: 1, discount: 0 }], { cartDiscount: 0, pays: [{ method: "cash", amount: 20 }], customerId: "c1", pointsRequested: 0, creditSale: true });
    expect(r.state.customers.find((c) => c.id === "c1")!.credit).toBeCloseTo(r.sale.total - 20, 2);
  });
  it("bundle sale deducts every component", () => {
    const s = openSession(seed(), "reg1", 0);
    const r = checkout(s, [{ productId: "bundle:bd1", qty: 1, discount: 0 }], { cartDiscount: 0, pays: [{ method: "cash", amount: 470 }], pointsRequested: 0 });
    expect(r.sale.lines[0]!.picks.length).toBeGreaterThanOrEqual(3);
  });
});

import { checkTenders, manualLoyaltyAllowed, syncOnce } from "@/lib/grocery/engine";
import { reconcileManual, syncSale } from "@/lib/grocery/store";

describe("Dual POS merge", () => {
  it("wallet needs a customer and balance; COD only for delivery", () => {
    expect(() => checkTenders([{ method: "wallet", amount: 10 }], { wallet: 0, hasCustomer: false, delivery: false })).toThrow("wallet-needs-customer");
    expect(() => checkTenders([{ method: "wallet", amount: 10 }], { wallet: 5, hasCustomer: true, delivery: false })).toThrow("wallet-insufficient");
    expect(() => checkTenders([{ method: "cod", amount: 10 }], { wallet: 0, hasCustomer: false, delivery: false })).toThrow("cod-only-for-delivery");
  });
  it("cashier manual loyalty needs permission, reason and daily cap", () => {
    expect(() => manualLoyaltyAllowed(100, { enabled: false, cap: 5000, usedToday: 0, reason: "x" })).toThrow("disabled");
    expect(() => manualLoyaltyAllowed(100, { enabled: true, cap: 5000, usedToday: 0, reason: " " })).toThrow("reason");
    expect(() => manualLoyaltyAllowed(100, { enabled: true, cap: 5000, usedToday: 4950, reason: "vip" })).toThrow("cap");
  });
  it("offline sync is idempotent", () => {
    const a = syncOnce([], "u1"); expect(a.duplicate).toBe(false);
    expect(syncOnce(a.synced, "u1").duplicate).toBe(true);
  });
  it("manual no-stock line keeps stock, then reconciles as a separate movement", () => {
    let s = openSession(seed(), "reg1", 0);
    s = { ...s, offline: true, manualItems: [{ id: "m1", name: "Loose sugar", price: 120, vatPct: 0, category: "Manual", sku: "", affectsStock: false }] };
    const r = checkout(s, [{ productId: "manual:m1", qty: 2, discount: 0 }], { cartDiscount: 0, pays: [{ method: "cash", amount: 240 }], pointsRequested: 0 });
    expect(r.sale.stockPosted).toBe(false);
    expect(r.sale.synced).toBe(false);
    const before = r.state.batches.filter((b) => b.productId === "rice-mini").reduce((a, b) => a + b.qty, 0);
    const after = reconcileManual(r.state, r.sale.id, "rice-mini");
    expect(after.batches.filter((b) => b.productId === "rice-mini").reduce((a, b) => a + b.qty, 0)).toBe(before - 2);
    expect(syncSale(after, r.sale.uuid!).state.sales[0]!.synced).toBe(true);
  });
  it("delivery fulfilment requires delivery details", () => {
    const s = openSession(seed(), "reg1", 0);
    expect(() => checkout(s, [{ productId: "soap-100", qty: 1, discount: 0 }], { cartDiscount: 0, pays: [{ method: "cash", amount: 100 }], pointsRequested: 0, fulfilment: "aleefmart_delivery" })).toThrow("delivery-details-required");
  });
});
