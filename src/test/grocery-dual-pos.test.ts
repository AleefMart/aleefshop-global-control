import { describe, expect, it } from "vitest";
import { checkout, openSession, reconcileManual, seed, syncSale } from "@/lib/grocery/store";

function manualSale() {
  const state = {
    ...openSession(seed(), "reg1", 0),
    offline: true,
    manualItems: [{ id: "loose", name: "Loose rice", price: 120, vatPct: 0, category: "Staples", sku: "", affectsStock: false }],
  };
  return checkout(state, [{ productId: "manual:loose", qty: 2, discount: 0 }], {
    cartDiscount: 0, pays: [{ method: "cash", amount: 240 }], pointsRequested: 0,
  });
}

describe("Dual POS audit preservation", () => {
  it("reconciles stock without rewriting the paid invoice, and blocks repeated posting", () => {
    const result = manualSale();
    const reconciled = reconcileManual(result.state, result.sale.id, "rice-mini");
    expect(reconciled.sales).toEqual(result.state.sales);
    expect(reconciled.moves.reduce((sum, move) => sum + move.qty, 0)).toBe(-2);
    expect(() => reconcileManual(reconciled, result.sale.id, "rice-mini")).toThrow("already-posted");
  });
  it("keeps the manual line name in its invoice snapshot", () => {
    expect(manualSale().sale.lines[0]?.name).toBe("✍ Loose rice");
  });
  it("demo replay refuses unknown operations and never adds another invoice", () => {
    const result = manualSale();
    const uuid = result.sale.uuid;
    if (!uuid) throw new Error("Missing operation UUID");
    const once = syncSale(result.state, uuid);
    const twice = syncSale(once.state, uuid);
    expect(twice.duplicate).toBe(true);
    expect(twice.state.sales).toHaveLength(1);
    expect(() => syncSale(result.state, "missing")).toThrow("sale-not-found");
  });
});