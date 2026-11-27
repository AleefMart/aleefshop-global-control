import { describe, expect, it } from "vitest";
import { assignCashier, distribute, payJournal, payable, poTotals, postJournal, receive, submitStatus, transfer, trialBalance, validateProduct, type BoProduct, type Journal, type Po } from "@/lib/backoffice/engine";

const prod: BoProduct = { id: "a", name: "Rice", sku: "R1", barcode: "1", category: "Rice", brand: "", unit: "kg", cost: 80, price: 95, wholesale: 90, vatPct: 0, reorder: 10, trackExpiry: false, supplierId: "s" };
const po: Po = { id: "PO1", supplierId: "s", warehouseId: "w", branchId: "b", at: "2026-11-01", lines: [{ productId: "a", qty: 10, cost: 100, received: 0, rejected: 0 }], discount: 100, vatPct: 5, status: "approved" };
const j = (lines: Journal["lines"], at = "2026-11-02", party?: string): Journal => ({ id: Math.random().toString(), at, memo: "", ref: "", branchId: "b", by: "x", lines, ...(party ? { party } : {}) });

describe("back office rules", () => {
  it("rejects duplicate SKU and selling below cost", () => {
    expect(validateProduct({ ...prod, id: "b" }, [prod])).toContain("SKU already exists");
    expect(validateProduct({ ...prod, price: 70, wholesale: 0 }, [])).toContain("Selling price is below cost");
  });
  it("PO totals apply discount before VAT", () => expect(poTotals(po)).toEqual({ sub: 1000, disc: 100, vat: 45, total: 945 }));
  it("large enterprise POs need approval, small shops don't", () => {
    expect(submitStatus("enterprise", 60000, 50000)).toBe("pending_approval");
    expect(submitStatus("small", 60000, 50000)).toBe("approved");
  });
  it("GRN cannot receive more than ordered and goes partial", () => {
    expect(() => receive(po, { a: { ok: 8, bad: 3 } })).toThrow();
    const r = receive(po, { a: { ok: 5, bad: 1 } });
    expect(r.po.status).toBe("partial");
    expect(r.value).toBe(472.5);
    expect(() => receive({ ...po, status: "draft" }, { a: { ok: 1, bad: 0 } })).toThrow();
  });
  it("journals must balance and respect the lock date", () => {
    expect(() => postJournal([], j([{ account: "cash", dr: 10, cr: 0 }]), "")).toThrow();
    expect(() => postJournal([], j([{ account: "cash", dr: 10, cr: 0 }, { account: "capital", dr: 0, cr: 10 }], "2026-10-31"), "2026-10-31")).toThrow();
  });
  it("supplier payment cannot exceed what is owed; trial balance stays equal", () => {
    let js = postJournal([], j([{ account: "inventory", dr: 500, cr: 0 }, { account: "payable", dr: 0, cr: 500 }], "2026-11-02", "s"), "");
    expect(() => payJournal("p", "2026-11-03", "s", 600, "cash", payable(js, "s"), "b", "x")).toThrow();
    js = postJournal(js, payJournal("p", "2026-11-03", "s", 200, "cash", payable(js, "s"), "b", "x"), "");
    expect(payable(js, "s")).toBe(300);
    const tb = trialBalance(js);
    expect(tb.dr).toBe(tb.cr);
  });
  it("transfers need stock at the source", () => {
    expect(() => transfer({ w1: { a: 2 } }, "w1", "w2", "a", 3)).toThrow();
    expect(transfer({ w1: { a: 5 } }, "w1", "w2", "a", 3)).toEqual({ w1: { a: 2 }, w2: { a: 3 } });
  });
  it("profit split by share, never over 100%", () => {
    expect(distribute([{ id: "x", name: "", phone: "", sharePct: 60, branchId: "" }, { id: "y", name: "", phone: "", sharePct: 40, branchId: "" }], 1000)).toEqual([{ id: "x", amount: 600 }, { id: "y", amount: 400 }]);
    expect(() => distribute([{ id: "x", name: "", phone: "", sharePct: 70, branchId: "" }, { id: "y", name: "", phone: "", sharePct: 40, branchId: "" }], 1000)).toThrow();
  });
  it("one cashier per active counter", () => {
    const cs = [{ id: "c1", name: "Counter 1", branchId: "b", cashierId: "k", active: true }, { id: "c2", name: "Counter 2", branchId: "b", cashierId: "", active: true }];
    expect(() => assignCashier(cs, "c2", { id: "k", name: "Karim", role: "cashier", branchId: "b" })).toThrow();
    expect(() => assignCashier(cs, "c2", { id: "z", name: "Zia", role: "accountant", branchId: "b" })).toThrow();
  });
});
