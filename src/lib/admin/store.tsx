import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { DEFAULT_RATES, type RateTable } from "./currency";
import { getCountry, type CountryStatus } from "./geo";
import { translate, LANGUAGES, type Lang, type TKey } from "./i18n";
import { syncModuleRegistry, type BusinessModule, type ModuleId } from "./modules";
import { SEED_ZONES, type Zone } from "./network";
import { SEED_PLANS, type Plan, type StoreControl } from "./plans";
import {
  GLOBAL_REWARD_RULES, SEED_REWARD_OVERRIDES, type RewardOverrides, type RewardRules,
} from "./rewards";
import { EMPTY_SCOPE, seedModuleMatrix, type ModuleMatrix, type Scope } from "./scope";
import {
  SEED_COUNTRY_OVERRIDES, SEED_POLICIES, seedGlobalSettings,
  type CountryOverrides, type PolicyDoc, type SettingMap,
} from "./settings";

export type AuditEntry = { at: string; action: string; scope: string };

type Data = {
  scope: Scope;
  lang: Lang;
  location: string | null;
  rates: RateTable;
  activeCurrencies: string[];
  globalSettings: SettingMap;
  overrides: CountryOverrides;
  policies: Record<string, PolicyDoc>;
  rewardGlobal: RewardRules;
  rewardOverrides: RewardOverrides;
  programsOff: string[]; // "<country|GLOBAL>:<programId>"
  zones: Zone[];
  matrix: ModuleMatrix;
  countryStatus: Record<string, CountryStatus>;
  features: Record<string, boolean>; // "<country|GLOBAL>:<module>:<feature>"
  addons: Record<string, string[]>; // addon -> scopes installed
  plans: Plan[];
  storePlans: Record<string, string>; // storeId -> planId (unset = seeded)
  storeControls: Record<string, StoreControl>;
  customModules: BusinessModule[];
  moduleCategories: Record<string, string[]>; // extra store categories per module
  audit: AuditEntry[];
};

const seed = (): Data => ({
  scope: EMPTY_SCOPE,
  lang: "en",
  location: null,
  rates: { ...DEFAULT_RATES },
  activeCurrencies: ["BDT", "AED", "USD", "EUR", "GBP", "SAR", "INR", "PKR", "MYR", "QAR", "OMR", "KWD", "SGD"],
  globalSettings: seedGlobalSettings(),
  overrides: structuredClone(SEED_COUNTRY_OVERRIDES),
  policies: structuredClone(SEED_POLICIES),
  rewardGlobal: { ...GLOBAL_REWARD_RULES },
  rewardOverrides: structuredClone(SEED_REWARD_OVERRIDES),
  programsOff: ["US:referral", "SG:probonus"],
  zones: SEED_ZONES,
  matrix: seedModuleMatrix(),
  countryStatus: {},
  features: { "PK:grocery:subscription-basket": false, "GLOBAL:restaurant:aggregator": false, "BD:restaurant:aggregator": true },
  addons: { "group-buy": ["GLOBAL"], "live-commerce": ["BD", "AE"], "pos-hardware": ["GLOBAL"], "fleet": ["BD", "AE", "SA"] },
  plans: structuredClone(SEED_PLANS),
  storePlans: {},
  storeControls: {},
  customModules: [],
  moduleCategories: {},
  audit: [],
});

const KEY = "aleefshop-orbit-v2-bdt";

type Ctx = Data & {
  hydrated: boolean;
  update: (fn: (d: Data) => Data, audit?: string) => void;
  setScope: (patch: Partial<Scope>) => void;
  t: (k: TKey) => string;
  rtl: boolean;
  reset: () => void;
};

const AdminContext = createContext<Ctx | null>(null);

export function AdminProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Data>(seed);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setData({ ...seed(), ...(JSON.parse(raw) as Partial<Data>) });
    } catch {
      /* ignore broken storage */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) localStorage.setItem(KEY, JSON.stringify(data));
  }, [data, hydrated]);

  useEffect(() => {
    const l = LANGUAGES.find((x) => x.code === data.lang);
    document.documentElement.lang = data.lang;
    document.documentElement.dir = l?.rtl ? "rtl" : "ltr";
  }, [data.lang]);

  const update = useCallback((fn: (d: Data) => Data, audit?: string) => {
    setData((d) => {
      const next = fn(d);
      if (!audit) return next;
      const scope = next.scope.country ?? "GLOBAL";
      return { ...next, audit: [{ at: new Date().toISOString(), action: audit, scope }, ...next.audit].slice(0, 60) };
    });
  }, []);

  const setScope = useCallback((patch: Partial<Scope>) => {
    setData((d) => {
      let s = { ...d.scope, ...patch };
      if ("country" in patch && patch.country !== d.scope.country) {
        s = { ...s, regionId: null, cityId: null, areaId: null, storeId: null, zoneId: null, nearby: false, currency: "AUTO" };
        const c = getCountry(patch.country);
        if (c && s.module && !(d.matrix[c.code] ?? []).includes(s.module)) s.module = null;
      }
      if ("regionId" in patch && patch.regionId !== d.scope.regionId) s = { ...s, cityId: null, areaId: null, storeId: null };
      if ("cityId" in patch && patch.cityId !== d.scope.cityId) s = { ...s, areaId: null, storeId: null };
      if ("areaId" in patch && patch.areaId !== d.scope.areaId) s = { ...s, storeId: null };
      if ("zoneId" in patch && !patch.zoneId) s = { ...s, nearby: false };
      return { ...d, scope: s };
    });
  }, []);

  // Keep the live module registry in step before children render.
  useMemo(() => syncModuleRegistry(data.customModules, data.moduleCategories), [data.customModules, data.moduleCategories]);

  const value = useMemo<Ctx>(
    () => ({
      ...data,
      hydrated,
      update,
      setScope,
      t: (k) => translate(data.lang, k),
      rtl: !!LANGUAGES.find((x) => x.code === data.lang)?.rtl,
      reset: () => setData(seed()),
    }),
    [data, hydrated, update, setScope],
  );

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

export function useAdmin(): Ctx {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error("useAdmin must be used inside AdminProvider");
  return ctx;
}

export function isModuleOn(matrix: ModuleMatrix, country: string, m: ModuleId) {
  return (matrix[country] ?? []).includes(m);
}

/** Feature switch: a country entry wins, otherwise the Global entry applies; default on. */
export function isFeatureOn(features: Record<string, boolean>, country: string | null, module: string, feature: string) {
  if (country) {
    const c = features[`${country}:${module}:${feature}`];
    if (c !== undefined) return c;
  }
  return features[`GLOBAL:${module}:${feature}`] ?? true;
}
