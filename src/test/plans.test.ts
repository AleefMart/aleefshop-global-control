import { describe, expect, it } from "vitest";
import { convert } from "@/lib/admin/currency";
import { cheapestPlan, commissionAmount, commissionRate, DEFAULT_CONTROL, featureAccess, SEED_PLANS, storeCanToggle } from "@/lib/admin/plans";
import { convertPoints, GLOBAL_REWARD_RULES, pointsEarned, pointsToMoney } from "@/lib/admin/rewards";

const plan = (id: string) => SEED_PLANS.find((p) => p.id === id)!;

describe("BDT base & 100 points per unit", () => {
  it("BDT is the base (rate 1)", () => expect(convert(100, "BDT", "BDT")).toBe(100));
  it("1 unit = 100 points", () => expect(pointsToMoney(100)).toBe(1));
  it("1% earn on 1000 BDT = 1000 points (10 BDT)", () => expect(pointsEarned(1000, "BDT", GLOBAL_REWARD_RULES)).toBe(1000));
  it("country change keeps point value: 3346 BDT-points → 100 AED-points", () => {
    expect(convertPoints(3346, "BDT", "AED")).toBe(100);
  });
});

describe("subscription plans", () => {
  it("product rate beats category and default", () => {
    expect(commissionRate(plan("p-product"), { productId: "sku-fresh-milk", category: "grocery" })).toBe(4);
  });
  it("category commission for fashion is 12%", () => {
    expect(commissionAmount(plan("p-category"), { amount: 1000, category: "fashion" })).toBe(120);
  });
  it("falls back to plan default", () => expect(commissionRate(plan("p-category"), { category: "b2b" })).toBe(8));
  it("high sales pick the yearly plan", () => {
    expect(cheapestPlan(SEED_PLANS, 1_000_000, "grocery")?.plan.id).toBe("p-yearly");
  });
  it("tiny sales pick a commission plan", () => {
    expect(cheapestPlan(SEED_PLANS, 5000, "grocery")?.plan.type).toBe("category-commission");
  });
});

describe("store entitlements", () => {
  const base = { module: "grocery" as const, featureId: "journals", masterOn: true, countryAllowsModule: true, control: DEFAULT_CONTROL };
  it("starter plan lacks accounting", () => {
    expect(featureAccess({ ...base, groupId: "erp-accounts", plan: plan("p-product") })).toBe("not-in-plan");
  });
  it("master off wins over plan", () => {
    expect(featureAccess({ ...base, groupId: "erp-accounts", masterOn: false, plan: plan("p-yearly") })).toBe("master-off");
  });
  it("store cannot toggle when master locks editing", () => {
    expect(storeCanToggle("on", { ...DEFAULT_CONTROL, editable: false })).toBe(false);
    expect(storeCanToggle("not-in-plan", DEFAULT_CONTROL)).toBe(false);
  });
});
