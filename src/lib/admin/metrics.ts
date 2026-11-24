import { convert, type RateTable } from "./currency";
import { hash, type Store } from "./network";

export function summarize(stores: Store[], currency: string, rates: RateTable) {
  const gmvBDT = stores.reduce((a, s) => a + s.gmvBDT, 0);
  const orders = stores.reduce((a, s) => a + s.orders, 0);
  const gmv = convert(gmvBDT, "BDT", currency, rates);
  return {
    gmv,
    orders,
    aov: orders ? gmv / orders : 0,
    stores: stores.length,
    active: stores.filter((s) => s.status === "active").length,
    sellers: stores.filter((s) => s.kind === "seller").length,
    modules: new Set(stores.map((s) => s.module)).size,
    countries: new Set(stores.map((s) => s.country)).size,
    netRevenue: gmv * 0.184,
  };
}

export function series(seedKey: string, total: number, days = 30): number[] {
  const out: number[] = [];
  let level = 0.75;
  for (let i = 0; i < days; i++) {
    const h = hash(`${seedKey}:${i}`);
    level += ((h % 100) - 42) / 900;
    level = Math.max(0.5, Math.min(1.35, level));
    out.push(((total / days) * level));
  }
  return out;
}

const EVENTS = [
  "settled an order batch",
  "submitted seller KYC",
  "updated item prices",
  "released shopping reward points",
  "opened a POS register session",
  "received a GRN from supplier",
  "requested a vendor payout",
  "changed delivery slot rules",
  "published a flash sale",
  "raised a refund request",
];

export function activityFor(stores: Store[], limit = 8) {
  return stores
    .slice()
    .sort((a, b) => hash(b.id + "act") - hash(a.id + "act"))
    .slice(0, limit)
    .map((s, i) => {
      const h = hash(s.id + "evt");
      return { id: s.id, store: s, text: EVENTS[h % EVENTS.length]!, minutes: 2 + i * 7 + (h % 6) };
    });
}
