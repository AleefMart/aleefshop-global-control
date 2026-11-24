import { convert, DEFAULT_RATES, type RateTable } from "./currency";
import { getCountry } from "./geo";

/** Fixed platform rule: 1 unit of any currency = 100 points (points are valued in the member's currency). */
export const POINTS_PER_UNIT = 100;

export type RewardRules = {
  /** Share of settled order value returned as points, in %. */
  earnPct: number;
  minRedeemPoints: number;
  expiryDays: number;
  /** Fee taken when a member redeems outside their home country. */
  crossBorderFeePct: number;
  /** Pay redemptions in the currency of the member's current location. */
  redeemAtLocation: boolean;
};

export type RewardOverrides = Record<string, Partial<RewardRules>>;

export const GLOBAL_REWARD_RULES: RewardRules = {
  earnPct: 1,
  minRedeemPoints: 500,
  expiryDays: 365,
  crossBorderFeePct: 2,
  redeemAtLocation: true,
};

export const SEED_REWARD_OVERRIDES: RewardOverrides = {
  BD: { earnPct: 1.5 },
  PK: { earnPct: 1.5, minRedeemPoints: 300 },
  AE: { earnPct: 1.2 },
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

/** Points for an order, in the order's own currency: value × earn% × 100. */
export function pointsEarned(amount: number, _currency: string, rules: RewardRules, _rates: RateTable = DEFAULT_RATES): number {
  if (amount <= 0) return 0;
  return Math.floor(amount * (rules.earnPct / 100) * POINTS_PER_UNIT + 1e-9);
}

/** Cash value of points in their own currency. */
export function pointsToMoney(points: number): number {
  return points / POINTS_PER_UNIT;
}

/** When a member's country changes, the balance keeps its real value: convert through BDT, re-express at 100 pts/unit. */
export function convertPoints(points: number, from: string, to: string, rates: RateTable = DEFAULT_RATES): number {
  return Math.round(convert(pointsToMoney(points), from, to, rates) * POINTS_PER_UNIT);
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
  const homeValue = pointsToMoney(args.points) * (1 - feePct / 100);
  return {
    currency,
    amount: convert(homeValue, home.currency, currency, rates),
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
