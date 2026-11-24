import { convert, DEFAULT_RATES, type RateTable } from "./currency";
import { getCountry } from "./geo";

export type RewardRules = {
  /** Points earned per 1 USD of settled order value. */
  earnPointsPerUSD: number;
  /** Cash value of one point, in USD. */
  pointValueUSD: number;
  minRedeemPoints: number;
  expiryDays: number;
  /** Fee taken when a member redeems outside their home country. */
  crossBorderFeePct: number;
  /** Pay redemptions in the currency of the member's current location. */
  redeemAtLocation: boolean;
};

export type RewardOverrides = Record<string, Partial<RewardRules>>;

export const GLOBAL_REWARD_RULES: RewardRules = {
  earnPointsPerUSD: 1,
  pointValueUSD: 0.01,
  minRedeemPoints: 500,
  expiryDays: 365,
  crossBorderFeePct: 2,
  redeemAtLocation: true,
};

export const SEED_REWARD_OVERRIDES: RewardOverrides = {
  BD: { earnPointsPerUSD: 1.5 },
  PK: { earnPointsPerUSD: 1.5, minRedeemPoints: 300 },
  AE: { pointValueUSD: 0.012 },
};

/** Country override layered on top of Global. Never mutates the global object. */
export function resolveRewardRules(
  global: RewardRules,
  overrides: RewardOverrides,
  country?: string | null,
): RewardRules {
  if (!country) return { ...global };
  return { ...global, ...(overrides[country] ?? {}) };
}

export function pointsEarned(
  amount: number,
  currency: string,
  rules: RewardRules,
  rates: RateTable = DEFAULT_RATES,
): number {
  if (amount <= 0) return 0;
  const usd = convert(amount, currency, "USD", rates);
  return Math.floor(usd * rules.earnPointsPerUSD);
}

export type Redemption = {
  currency: string;
  amount: number;
  feePct: number;
  crossBorder: boolean;
  eligible: boolean;
};

export function redeemValue(args: {
  points: number;
  homeCountry: string;
  locationCountry?: string | null;
  global: RewardRules;
  overrides: RewardOverrides;
  rates?: RateTable;
}): Redemption {
  const rates = args.rates ?? DEFAULT_RATES;
  const rules = resolveRewardRules(args.global, args.overrides, args.homeCountry);
  const home = getCountry(args.homeCountry);
  if (!home) throw new Error(`Unknown country ${args.homeCountry}`);
  const location = args.locationCountry ? getCountry(args.locationCountry) : undefined;
  const crossBorder = !!location && location.code !== home.code;
  const currency = rules.redeemAtLocation && location ? location.currency : home.currency;
  const feePct = crossBorder ? rules.crossBorderFeePct : 0;
  const usd = args.points * rules.pointValueUSD * (1 - feePct / 100);
  return {
    currency,
    amount: convert(usd, "USD", currency, rates),
    feePct,
    crossBorder,
    eligible: args.points >= rules.minRedeemPoints,
  };
}

export type RewardProgram = {
  id: string;
  name: string;
  asset: string;
  desc: string;
  engine: string;
};

export const REWARD_PROGRAMS: RewardProgram[] = [
  { id: "shopping", name: "Daily Shopping Reward", asset: "SHOPPING_REWARD_POINT", engine: "Shared reward engine", desc: "G1–G10 schedule for Silver+ members on settled commission orders" },
  { id: "probonus", name: "Pro Promotion Bonus", asset: "PRO_BONUS_POINT", engine: "SE-03", desc: "Rank-specific bonus released on a settled SE-02 promotion event" },
  { id: "cashback", name: "Cashback", asset: "CASHBACK", engine: "Wallet", desc: "Percentage back to wallet on eligible orders" },
  { id: "referral", name: "Vendor Referral", asset: "VENDOR_REFERRAL", engine: "Direct contract", desc: "Lifetime share of a referred seller's net platform fee" },
  { id: "coins", name: "Store Coins", asset: "STORE_COIN", engine: "Store ledger", desc: "Store-issued coins redeemable only at that store" },
  { id: "leadership", name: "Leadership Commission", asset: "CASH", engine: "SE-04", desc: "Cash commission for leadership ranks" },
];
