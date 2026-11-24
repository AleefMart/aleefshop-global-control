// Rates are "units of currency per 1 AED" — the platform default currency in the
// AleefMart `currencies` table (AED is_default = 1). Source: exchangerate-api snapshot.
export type Currency = {
  code: string;
  symbol: string;
  name: string;
  rate: number; // per 1 AED
  decimals: number;
};

export const BASE_CURRENCY = "AED";

export const CURRENCIES: Currency[] = [
  { code: "AED", symbol: "د.إ", name: "UAE Dirham", rate: 1, decimals: 2 },
  { code: "USD", symbol: "$", name: "US Dollar", rate: 0.27, decimals: 2 },
  { code: "EUR", symbol: "€", name: "Euro", rate: 0.23, decimals: 2 },
  { code: "GBP", symbol: "£", name: "British Pound", rate: 0.21, decimals: 2 },
  { code: "BDT", symbol: "৳", name: "Bangladeshi Taka", rate: 33.46, decimals: 2 },
  { code: "SAR", symbol: "﷼", name: "Saudi Riyal", rate: 1.02, decimals: 2 },
  { code: "INR", symbol: "₹", name: "Indian Rupee", rate: 22.7, decimals: 2 },
  { code: "PKR", symbol: "₨", name: "Pakistani Rupee", rate: 76.1, decimals: 0 },
  { code: "MYR", symbol: "RM", name: "Malaysian Ringgit", rate: 1.2, decimals: 2 },
  { code: "QAR", symbol: "ر.ق", name: "Qatari Riyal", rate: 0.99, decimals: 2 },
  { code: "OMR", symbol: "ر.ع.", name: "Omani Rial", rate: 0.105, decimals: 3 },
  { code: "KWD", symbol: "د.ك", name: "Kuwaiti Dinar", rate: 0.083, decimals: 3 },
  { code: "SGD", symbol: "S$", name: "Singapore Dollar", rate: 0.35, decimals: 2 },
  { code: "CAD", symbol: "C$", name: "Canadian Dollar", rate: 0.37, decimals: 2 },
  { code: "AUD", symbol: "A$", name: "Australian Dollar", rate: 0.38, decimals: 2 },
];

export type RateTable = Record<string, number>;

export const DEFAULT_RATES: RateTable = Object.fromEntries(CURRENCIES.map((c) => [c.code, c.rate]));

export function getCurrency(code: string): Currency {
  return CURRENCIES.find((c) => c.code === code) ?? CURRENCIES[1]!;
}

function rateOf(code: string, rates: RateTable): number {
  const r = rates[code];
  if (r === undefined || r <= 0) throw new Error(`No exchange rate for ${code}`);
  return r;
}

/** Convert an amount between any two currencies through the AED base. */
export function convert(amount: number, from: string, to: string, rates: RateTable = DEFAULT_RATES): number {
  if (from === to) return amount;
  const aed = amount / rateOf(from, rates);
  return aed * rateOf(to, rates);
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
