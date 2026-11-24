import { describe, expect, it } from "vitest";

import { convert } from "@/lib/admin/currency";
import { STORES, SEED_ZONES } from "@/lib/admin/network";
import {
  GLOBAL_REWARD_RULES, pointsEarned, redeemValue, resolveRewardRules, SEED_REWARD_OVERRIDES,
} from "@/lib/admin/rewards";
import { EMPTY_SCOPE, filterStores, seedModuleMatrix } from "@/lib/admin/scope";
import { resolveSetting, seedGlobalSettings } from "@/lib/admin/settings";

describe("multi-currency conversion", () => {
  it("converts BDT to USD through the BDT base", () => {
    expect(convert(1000, "BDT", "USD")).toBeCloseTo(8.0693, 3);
  });
});

describe("reward points", () => {
  it("Bangladesh earns 1.5% of order value as points (100 pts = 1 BDT)", () => {
    const rules = resolveRewardRules(GLOBAL_REWARD_RULES, SEED_REWARD_OVERRIDES, "BD");
    expect(pointsEarned(1000, "BDT", rules)).toBe(1500);
  });

  it("a country override never changes the Global rules", () => {
    const global = { ...GLOBAL_REWARD_RULES };
    resolveRewardRules(global, { BD: { earnPct: 9 } }, "BD");
    expect(global.earnPct).toBe(1);
  });

  it("redeems in the current-location currency with the cross-border fee", () => {
    const r = redeemValue({ points: 1000, homeCountry: "BD", locationCountry: "AE", global: GLOBAL_REWARD_RULES, overrides: SEED_REWARD_OVERRIDES });
    expect(r.currency).toBe("AED");
    expect(r.feePct).toBe(2);
    expect(r.amount).toBeCloseTo(9.8 / 33.46, 6);
  });

  it("redeems at home with no fee in the home currency", () => {
    const r = redeemValue({ points: 1000, homeCountry: "BD", locationCountry: "BD", global: GLOBAL_REWARD_RULES, overrides: SEED_REWARD_OVERRIDES });
    expect(r.currency).toBe("BDT");
    expect(r.feePct).toBe(0);
    expect(r.amount).toBeCloseTo(10, 6);
  });
});

describe("country business settings", () => {
  it("inherited money values convert from USD to the local currency", () => {
    const r = resolveSetting("minOrder", seedGlobalSettings(), {}, "BD");
    expect(r.source).toBe("global");
    expect(r.value).toBeCloseTo(371.78, 2);
  });

  it("a non-editable Global setting locks out country overrides", () => {
    const g = seedGlobalSettings();
    g["tax"] = { enabled: true, editable: false, value: 5 };
    const r = resolveSetting("tax", g, { BD: { tax: { enabled: true, editable: true, value: 7.5 } } }, "BD");
    expect(r.locked).toBe(true);
    expect(r.value).toBe(5);
  });
});

describe("scope filters", () => {
  it("including nearby zones widens a zone's store list", () => {
    const matrix = seedModuleMatrix();
    const zone = { ...EMPTY_SCOPE, country: "BD", zoneId: "z-BD-dhaka" };
    const only = filterStores(zone, STORES, SEED_ZONES, matrix);
    const near = filterStores({ ...zone, nearby: true }, STORES, SEED_ZONES, matrix);
    expect(only.length).toBeGreaterThan(0);
    expect(near.length).toBeGreaterThan(only.length);
  });

  it("a module switched off in a country hides its stores there", () => {
    const matrix = seedModuleMatrix();
    matrix["BD"] = (matrix["BD"] ?? []).filter((m) => m !== "grocery");
    const res = filterStores({ ...EMPTY_SCOPE, country: "BD", module: "grocery" }, STORES, SEED_ZONES, matrix);
    expect(res).toHaveLength(0);
  });
});

import { buildCustomModule, MODULES as REG, syncModuleRegistry } from "@/lib/admin/modules";

describe("business module registry", () => {
  it("ships 20 built-in business modules", () => {
    syncModuleRegistry([], {});
    expect(REG.length).toBe(20);
  });
  it("custom module copies template groups and gets a unique id", () => {
    const m = buildCustomModule({ name: "Grocery", templateId: "grocery", categories: ["A", "a", " B "] }, ["grocery"]);
    expect(m.id).toBe("grocery-2");
    expect(m.categories).toEqual(["A", "B"]);
    expect(m.groups.length).toBe(REG.find((x) => x.id === "grocery")!.groups.length);
  });
  it("extra categories add to a module without touching built-ins", () => {
    syncModuleRegistry([], { grocery: ["Hypermarket", "Kiosk"] });
    const cats = REG.find((x) => x.id === "grocery")!.categories;
    expect(cats.filter((c) => c === "Hypermarket").length).toBe(1);
    expect(cats).toContain("Kiosk");
    syncModuleRegistry([], {});
    expect(REG.find((x) => x.id === "grocery")!.categories).not.toContain("Kiosk");
  });
});
