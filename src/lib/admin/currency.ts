// Rates are "units of currency per 1 BDT" — BDT is the platform base currency.
// Source: exchangerate-api snapshot.
export type Currency = {
  code: string;
  symbol: string;
  name: string;
  rate: number; // per 1 BDT
  decimals: number;
};

export const BASE_CURRENCY = "BDT";

export const CURRENCIES: Currency[] = [
  { code: "BDT", symbol: "৳", name: "Bangladeshi Taka", rate: 1, decimals: 2 },
  { code: "AED", symbol: "د.إ", name: "UAE Dirham", rate: 0.02988643, decimals: 2 },
  { code: "USD", symbol: "$", name: "US Dollar", rate: 0.00806934, decimals: 2 },
  { code: "EUR", symbol: "€", name: "Euro", rate: 0.00687388, decimals: 2 },
  { code: "GBP", symbol: "£", name: "British Pound", rate: 0.00627615, decimals: 2 },
  { code: "SAR", symbol: "﷼", name: "Saudi Riyal", rate: 0.03048416, decimals: 2 },
  { code: "INR", symbol: "₹", name: "Indian Rupee", rate: 0.678422, decimals: 2 },
  { code: "PKR", symbol: "₨", name: "Pakistani Rupee", rate: 2.27435744, decimals: 0 },
  { code: "MYR", symbol: "RM", name: "Malaysian Ringgit", rate: 0.03586372, decimals: 2 },
  { code: "QAR", symbol: "ر.ق", name: "Qatari Riyal", rate: 0.02958757, decimals: 2 },
  { code: "OMR", symbol: "ر.ع.", name: "Omani Rial", rate: 0.00313808, decimals: 3 },
  { code: "KWD", symbol: "د.ك", name: "Kuwaiti Dinar", rate: 0.00248057, decimals: 3 },
  { code: "SGD", symbol: "S$", name: "Singapore Dollar", rate: 0.01046025, decimals: 2 },
  { code: "CAD", symbol: "C$", name: "Canadian Dollar", rate: 0.01105798, decimals: 2 },
  { code: "AUD", symbol: "A$", name: "Australian Dollar", rate: 0.01135684, decimals: 2 },
];

export type RateTable = Record<string, number>;

export const DEFAULT_RATES: RateTable = Object.fromEntries(CURRENCIES.map((c) => [c.code, c.rate]));

export function getCurrency(code: string): Currency {
  return CURRENCIES.find((c) => c.code === code) ?? CURRENCIES[0]!;
}

function rateOf(code: string, rates: RateTable): number {
  const r = rates[code];
  if (r === undefined || r <= 0) throw new Error(`No exchange rate for ${code}`);
  return r;
}

/** Convert an amount between any two currencies through the BDT base. */
export function convert(amount: number, from: string, to: string, rates: RateTable = DEFAULT_RATES): number {
  if (from === to) return amount;
  const base = amount / rateOf(from, rates);
  return base * rateOf(to, rates);
}

export function formatMoney(amount: number, code: string, opts: { compact?: boolean } = {}): string {
  const c = getCurrency(code);
  const abs = Math.abs(amount);
  if (opts.compact && abs >= 1000) {
    const units: [number, string][] = [
      [1e9, "B"],
      [1e6, "M"],
      [1e3, "K"],
    ];
    for (const [v, s] of units) {
      if (abs >= v) return `${c.symbol}${(amount / v).toFixed(abs / v >= 100 ? 0 : 2)}${s}`;
    }
  }
  return `${c.symbol}${amount.toLocaleString("en-US", {
    minimumFractionDigits: c.decimals,
    maximumFractionDigits: c.decimals,
  })}`;
}
