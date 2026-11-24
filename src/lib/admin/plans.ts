import { convert, DEFAULT_RATES, type RateTable } from "./currency";
import { allGroups, getModule, type ModuleId } from "./modules";

export type PlanType = "product-commission" | "category-commission" | "module" | "monthly" | "yearly";

export type Plan = {
  id: string;
  name: string;
  type: PlanType;
  /** Fee per billing period in BDT (base). 0 for pure commission plans. */
  feeBDT: number;
  /** Default commission % on each sale. */
  commissionPct: number;
  /** Category rate overrides (category-commission plans). */
  categoryRates?: Record<string, number>;
  /** Product rate overrides (product-commission plans). */
  productRates?: Record<string, number>;
  /** Modules this plan unlocks; "all" = every module the country allows. */
  modules: ModuleId[] | "all";
  /** Feature groups unlocked; "all" = every group of the unlocked modules. */
  groups: string[] | "all";
  addons: string[];
  maxProducts: number | null;
};

export const PLAN_TYPE_LABEL: Record<PlanType, string> = {
  "product-commission": "Product-based commission",
  "category-commission": "Category-based commission",
  module: "Store-module subscription",
  monthly: "Monthly subscription",
  yearly: "Yearly subscription",
};

const CORE = ["erp-sales", "erp-inventory", "erp-customers", "common"];

export const SEED_PLANS: Plan[] = [
  { id: "p-product", name: "Starter · Product commission", type: "product-commission", feeBDT: 0, commissionPct: 10,
    productRates: { "sku-fresh-milk": 4, "sku-iphone": 3 }, modules: "all", groups: CORE, addons: [], maxProducts: 200 },
  { id: "p-category", name: "Smart · Category commission", type: "category-commission", feeBDT: 0, commissionPct: 8,
    categoryRates: { grocery: 5, pharmacy: 6, fashion: 12, electronics: 4, restaurant: 15 }, modules: "all", groups: [...CORE, "erp-purchase", "erp-reports"], addons: [], maxProducts: 1000 },
  { id: "p-module", name: "Module Pro · per ERP engine", type: "module", feeBDT: 1500, commissionPct: 3,
    modules: ["pharmacy"], groups: "all", addons: ["pos-hardware"], maxProducts: null },
  { id: "p-monthly", name: "Growth · Monthly", type: "monthly", feeBDT: 2500, commissionPct: 2,
    modules: "all", groups: "all", addons: ["pos-hardware"], maxProducts: 5000 },
  { id: "p-yearly", name: "Scale · Yearly", type: "yearly", feeBDT: 25000, commissionPct: 1,
    modules: "all", groups: "all", addons: ["pos-hardware", "fleet", "live-commerce"], maxProducts: null },
];

/** Commission % for one sale line: product rate > category rate > plan default. */
export function commissionRate(plan: Plan, line: { productId?: string; category?: string }): number {
  const p = line.productId ? plan.productRates?.[line.productId] : undefined;
  if (p !== undefined) return p;
  const c = line.category ? plan.categoryRates?.[line.category] : undefined;
  if (c !== undefined) return c;
  return plan.commissionPct;
}

export function commissionAmount(plan: Plan, line: { amount: number; productId?: string; category?: string }): number {
  return Math.round(line.amount * commissionRate(plan, line)) / 100;
}

/** Plan fee shown in any currency (stored in BDT). */
export function planFee(plan: Plan, currency: string, rates: RateTable = DEFAULT_RATES): number {
  return convert(plan.feeBDT, "BDT", currency, rates);
}

/** Effective monthly cost, so monthly and yearly plans compare fairly. */
export function monthlyEquivalentBDT(plan: Plan): number {
  return plan.type === "yearly" ? plan.feeBDT / 12 : plan.feeBDT;
}

/** Best plan for a store's expected monthly sales: lowest fee + commission. */
export function cheapestPlan(plans: Plan[], monthlySalesBDT: number, category: string): { plan: Plan; costBDT: number } | undefined {
  let best: { plan: Plan; costBDT: number } | undefined;
  for (const plan of plans) {
    const costBDT = monthlyEquivalentBDT(plan) + monthlySalesBDT * commissionRate(plan, { category }) / 100;
    if (!best || costBDT < best.costBDT) best = { plan, costBDT };
  }
  return best;
}

// ---------- Store entitlement engine ----------

/** Why a feature is or isn't available to a store admin. Order = precedence. */
export type AccessState = "on" | "master-off" | "country-module-off" | "not-in-plan" | "store-off";

export type StoreControl = {
  enabled: boolean;          // master can suspend a whole store workspace
  editable: boolean;         // master lets store super admin toggle their own features
  off: string[];             // features the store admin switched off for themselves
};

export const DEFAULT_CONTROL: StoreControl = { enabled: true, editable: true, off: [] };

export function planIncludes(plan: Plan, module: ModuleId, groupId: string): boolean {
  const modOk = plan.modules === "all" || plan.modules.includes(module);
  const groupOk = plan.groups === "all" || plan.groups.includes(groupId);
  return modOk && groupOk;
}

/**
 * Store access = Master switch ∧ country allows module ∧ plan includes group ∧ store's own toggle.
 * The store can never grant itself something Master or the plan withholds.
 */
export function featureAccess(args: {
  module: ModuleId;
  groupId: string;
  featureId: string;
  masterOn: boolean;
  countryAllowsModule: boolean;
  plan: Plan;
  control: StoreControl;
}): AccessState {
  if (!args.control.enabled || !args.masterOn) return "master-off";
  if (!args.countryAllowsModule) return "country-module-off";
  if (!planIncludes(args.plan, args.module, args.groupId)) return "not-in-plan";
  if (args.control.off.includes(args.featureId)) return "store-off";
  return "on";
}

export function storeWorkspace(args: {
  module: ModuleId;
  plan: Plan;
  control: StoreControl;
  countryAllowsModule: boolean;
  isMasterOn: (featureId: string) => boolean;
}) {
  const m = getModule(args.module);
  if (!m) return [];
  return allGroups(m).map((g) => ({
    group: g,
    features: g.features.map((f) => ({
      feature: f,
      state: featureAccess({
        module: args.module, groupId: g.id, featureId: f.id, masterOn: args.isMasterOn(f.id),
        countryAllowsModule: args.countryAllowsModule, plan: args.plan, control: args.control,
      }),
    })),
  }));
}

/** Store admin may toggle only features that are on or self-disabled, and only when Master made the store editable. */
export function storeCanToggle(state: AccessState, control: StoreControl): boolean {
  return control.editable && (state === "on" || state === "store-off");
}

/** Seed plan per store: deterministic spread over plans. */
export function seedPlanFor(storeId: string, commissionModel: string): string {
  if (commissionModel === "subscription") return storeId.length % 2 ? "p-monthly" : "p-yearly";
  return storeId.length % 3 === 0 ? "p-product" : "p-category";
}
