import { convert, DEFAULT_RATES, type RateTable } from "./currency";
import { getCountry } from "./geo";

export type SettingType = "toggle" | "money" | "percent" | "days" | "number";
export type SettingGroup = "common" | "rules";

export type SettingDef = {
  key: string;
  label: string;
  group: SettingGroup;
  type: SettingType;
  help: string;
  /** Global default. Money values are stored in USD. */
  value?: number;
};

export type SettingValue = { enabled: boolean; editable: boolean; value?: number };
export type SettingMap = Record<string, SettingValue>;
export type CountryOverrides = Record<string, SettingMap>;

export const SETTING_DEFS: SettingDef[] = [
  { key: "cod", label: "Cash on delivery", group: "common", type: "toggle", help: "Allow COD at checkout" },
  { key: "digital", label: "Digital payments", group: "common", type: "toggle", help: "Cards, wallets and mobile banking" },
  { key: "wallet", label: "Customer wallet", group: "common", type: "toggle", help: "Wallet top-up and pay with balance" },
  { key: "guest", label: "Guest checkout", group: "common", type: "toggle", help: "Order without an account" },
  { key: "multiVendorCart", label: "Multi-vendor cart", group: "common", type: "toggle", help: "Items from several sellers in one cart" },
  { key: "scheduled", label: "Scheduled delivery", group: "common", type: "toggle", help: "Pick a delivery slot" },
  { key: "rewards", label: "Reward points", group: "common", type: "toggle", help: "Earn and redeem points" },
  { key: "cashback", label: "Cashback", group: "common", type: "toggle", help: "Cashback to wallet" },
  { key: "collab", label: "User collaboration", group: "common", type: "toggle", help: "Group buying, shared carts and community" },
  { key: "reviewModeration", label: "Review moderation", group: "common", type: "toggle", help: "Approve reviews before publishing" },
  { key: "minOrder", label: "Minimum order", group: "rules", type: "money", value: 3, help: "Smallest order value" },
  { key: "maxCod", label: "Max COD amount", group: "rules", type: "money", value: 400, help: "Above this, prepay is required" },
  { key: "deliveryBase", label: "Base delivery fee", group: "rules", type: "money", value: 1.5, help: "Before zone surcharges" },
  { key: "tax", label: "VAT / GST", group: "rules", type: "percent", value: 5, help: "Default tax rate" },
  { key: "commission", label: "Platform commission", group: "rules", type: "percent", value: 12, help: "Default seller commission" },
  { key: "returnWindow", label: "Return window", group: "rules", type: "days", value: 7, help: "Days to request a return" },
];

export function seedGlobalSettings(): SettingMap {
  return Object.fromEntries(
    SETTING_DEFS.map((d) => [d.key, { enabled: d.key !== "guest", editable: true, ...(d.value !== undefined ? { value: d.value } : {}) }]),
  );
}

export const SEED_COUNTRY_OVERRIDES: CountryOverrides = {
  BD: { tax: { enabled: true, editable: true, value: 7.5 }, maxCod: { enabled: true, editable: true, value: 30000 } },
  AE: { tax: { enabled: true, editable: true, value: 5 }, guest: { enabled: true, editable: true } },
  SA: { tax: { enabled: true, editable: true, value: 15 } },
  IN: { tax: { enabled: true, editable: true, value: 18 } },
  GB: { cod: { enabled: false, editable: true }, tax: { enabled: true, editable: true, value: 20 } },
  US: { cod: { enabled: false, editable: true } },
};

export type Resolved = SettingValue & { source: "global" | "country"; locked: boolean };

/**
 * Resolve one setting for a country. Money values inherited from Global are converted
 * from USD to the country's currency; country overrides are already local.
 * A Global value marked non-editable locks every country to the Global value.
 */
export function resolveSetting(
  key: string,
  global: SettingMap,
  overrides: CountryOverrides,
  country?: string | null,
  rates: RateTable = DEFAULT_RATES,
): Resolved {
  const def = SETTING_DEFS.find((d) => d.key === key);
  const g = global[key];
  if (!def || !g) throw new Error(`Unknown setting ${key}`);
  const c = country ? getCountry(country) : undefined;
  const localize = (v: SettingValue): SettingValue =>
    def.type === "money" && v.value !== undefined && c
      ? { ...v, value: Math.round(convert(v.value, "USD", c.currency, rates) * 100) / 100 }
      : v;
  if (!c) return { ...g, source: "global", locked: false };
  const locked = !g.editable;
  const o = overrides[c.code]?.[key];
  if (o && !locked) return { ...o, source: "country", locked };
  return { ...localize(g), source: "global", locked };
}

export type PolicyDoc = { policy: string; terms: string; version: number; publishedAt: string };

export const SEED_POLICIES: Record<string, PolicyDoc> = {
  GLOBAL: {
    policy:
      "AleefShop sellers must list genuine products, honour displayed prices, and dispatch within the promised window. Prohibited items are blocked platform-wide.",
    terms:
      "By using AleefShop you agree to the marketplace terms, the refund policy of your country, and the reward point rules published for your market.",
    version: 6,
    publishedAt: "2026-11-16",
  },
  BD: {
    policy: "Bangladesh sellers follow BSTI labelling and the Consumer Rights Protection Act 2009. COD orders above the COD limit require prepayment via bKash, Nagad or card.",
    terms: "Prices are in BDT and include VAT where applicable. Returns accepted within 7 days for unopened goods.",
    version: 3,
    publishedAt: "2026-10-02",
  },
  AE: {
    policy: "UAE sellers must hold a valid trade licence. VAT at 5% is included in displayed prices.",
    terms: "Prices in AED. Federal Law No. 15 of 2020 on consumer protection applies.",
    version: 2,
    publishedAt: "2026-09-14",
  },
};
