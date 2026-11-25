/**
 * Grocery ERP engine — pure rules shared by the Store Panel demo and mirrored by Laravel sprint2-grocery.
 * Money is in the store's local currency; points: 100 points = 1 currency unit.
 */
export const POINTS_PER_UNIT = 100;

export type Unit = "pcs" | "kg" | "g" | "L" | "ml" | "pack";
export type Product = {
  id: string; sku: string; barcode: string; name: string; category: string; brand: string; unit: Unit;
  price: number; cost: number; mrp: number; vatPct: number; vatInclusive: boolean; reorder: number; weighable: boolean; active: boolean;
  tiers?: PriceTier[]; packs?: PackUnit[]; sub?: string; company?: string; supplier?: string;
};
export type Batch = { id: string; productId: string; qty: number; cost: number; expiry: string; received: string };
export type MoveType = "purchase" | "sale" | "return" | "adjustment" | "damage";
export type Movement = { id: string; at: string; productId: string; batchId: string; qty: number; type: MoveType; ref: string };
export type Promo = {
  id: string; name: string; kind: "percent" | "fixed" | "bogo"; value: number; buy?: number; get?: number;
  scope: "product" | "category"; target: string; from: string; to: string; active: boolean;
};
export type CartLine = { productId: string; qty: number; discount: number };
export type Customer = { id: string; name: string; phone: string; points: number; credit: number; creditLimit: number; wallet?: number };
export type Payment = { method: "cash" | "card" | "bank" | "bkash" | "wallet" | "qr" | "cod" | "credit"; amount: number; ref?: string };

const r2 = (n: number) => Math.round(n * 100) / 100;

export function stockOf(batches: Batch[], productId: string, today: string, includeExpired = false): number {
  return r2(batches.filter((b) => b.productId === productId && (includeExpired || b.expiry >= today)).reduce((s, b) => s + b.qty, 0));
}

/** FEFO: take earliest-expiry, non-expired batches first. Throws if not enough sellable stock (no overselling). */
export function fefoAllocate(batches: Batch[], productId: string, qty: number, today: string) {
  const usable = batches.filter((b) => b.productId === productId && b.qty > 0 && b.expiry >= today).sort((a, b) => a.expiry.localeCompare(b.expiry));
  let left = qty;
  const picks: { batchId: string; qty: number; cost: number }[] = [];
  for (const b of usable) {
    if (left <= 0) break;
    const take = Math.min(b.qty, left);
    picks.push({ batchId: b.id, qty: r2(take), cost: b.cost });
    left = r2(left - take);
  }
  if (left > 0) throw new Error(`insufficient-stock:${productId}`);
  return picks;
}

export function applyPicks(batches: Batch[], picks: { batchId: string; qty: number }[], sign: 1 | -1): Batch[] {
  return batches.map((b) => {
    const p = picks.filter((x) => x.batchId === b.id).reduce((s, x) => s + x.qty, 0);
    return p ? { ...b, qty: r2(b.qty + sign * p) } : b;
  });
}

export function promoActive(p: Promo, today: string) {
  return p.active && p.from <= today && today <= p.to;
}

/** Best single promotion discount for a line (never above the line value). */
export function bestPromoDiscount(product: Product, qty: number, promos: Promo[], today: string) {
  const gross = product.price * qty;
  let best = 0; let name = "";
  for (const p of promos) {
    if (!promoActive(p, today)) continue;
    if (p.scope === "product" ? p.target !== product.id : p.target !== product.category) continue;
    let d = 0;
    if (p.kind === "percent") d = gross * (p.value / 100);
    else if (p.kind === "fixed") d = p.value * qty;
    else if (p.kind === "bogo" && p.buy && p.get) d = Math.floor(qty / (p.buy + p.get)) * p.get * product.price;
    d = Math.min(d, gross);
    if (d > best) { best = d; name = p.name; }
  }
  return { discount: r2(best), promo: name };
}

export type Totals = {
  lines: { productId: string; name: string; qty: number; price: number; gross: number; promo: string; discount: number; net: number; vat: number }[];
  subtotal: number; discount: number; cartDiscount: number; vat: number; total: number;
};

/** Cart totals: line promo + manual discount, cart discount spread pro-rata, VAT inclusive/exclusive per product. */
export function cartTotals(cart: CartLine[], products: Product[], promos: Promo[], today: string, cartDiscount = 0): Totals {
  const base = cart.map((l) => {
    const p = products.find((x) => x.id === l.productId);
    if (!p) throw new Error(`unknown-product:${l.productId}`);
    const unit = tierPrice(p.price, p.tiers, l.qty);
    const gross = r2(unit * l.qty);
    const promo = bestPromoDiscount({ ...p, price: unit }, l.qty, promos, today);
    const discount = Math.min(gross, r2(promo.discount + l.discount));
    return { p, l, gross, promo: promo.promo, discount, after: gross - discount };
  });
  const afterSum = base.reduce((s, x) => s + x.after, 0);
  const cd = Math.min(Math.max(0, cartDiscount), afterSum);
  const lines = base.map(({ p, l, gross, promo, discount, after }) => {
    const share = afterSum ? (after / afterSum) * cd : 0;
    const taxable = after - share;
    const rate = p.vatPct / 100;
    const vat = p.vatInclusive ? taxable - taxable / (1 + rate) : taxable * rate;
    const net = p.vatInclusive ? taxable : taxable + vat;
    return { productId: p.id, name: p.name, qty: l.qty, price: tierPrice(p.price, p.tiers, l.qty), gross, promo, discount: r2(discount + share), net: r2(net), vat: r2(vat) };
  });
  const subtotal = r2(lines.reduce((s, x) => s + x.gross, 0));
  return {
    lines, subtotal,
    discount: r2(lines.reduce((s, x) => s + x.discount, 0)),
    cartDiscount: r2(cd),
    vat: r2(lines.reduce((s, x) => s + x.vat, 0)),
    total: r2(lines.reduce((s, x) => s + x.net, 0)),
  };
}

/** Cashier discount caps by role (percent of subtotal). */
export const DISCOUNT_CAP: Record<StaffRole, number> = { owner: 100, manager: 20, cashier: 5, stock_keeper: 0 };
export type StaffRole = "owner" | "manager" | "cashier" | "stock_keeper";
export function discountAllowed(role: StaffRole, subtotal: number, discount: number) {
  return discount <= subtotal * (DISCOUNT_CAP[role] / 100) + 1e-9;
}

export const PERMISSIONS: Record<StaffRole, string[]> = {
  owner: ["pos", "inventory", "purchases", "customers", "promotions", "orders", "reports", "settings"],
  manager: ["pos", "inventory", "purchases", "customers", "promotions", "orders", "reports"],
  cashier: ["pos", "customers", "orders"],
  stock_keeper: ["inventory", "purchases"],
};

/** Points redemption: capped by balance and sale total; min points. 100 pts = 1 unit. */
export function redeem(balance: number, requested: number, total: number, minPoints = 100) {
  if (requested <= 0) return { points: 0, value: 0 };
  if (requested < minPoints) throw new Error("below-minimum");
  if (requested > balance) throw new Error("insufficient-points");
  const points = Math.min(requested, Math.floor(total * POINTS_PER_UNIT));
  return { points, value: r2(points / POINTS_PER_UNIT) };
}

/** Earn: earnPct % of paid amount returned as points (e.g. 1% of 500 BDT = 5 BDT = 500 pts). */
export function earnPoints(paid: number, earnPct: number) {
  return Math.floor(paid * (earnPct / 100) * POINTS_PER_UNIT);
}

/** Split payments: must cover total; only cash gives change; credit limited by customer limit. */
export function settle(total: number, pays: Payment[], customer?: Customer) {
  const paid = r2(pays.reduce((s, p) => s + p.amount, 0));
  if (paid + 1e-9 < total) throw new Error("underpaid");
  const nonCash = r2(pays.filter((p) => p.method !== "cash").reduce((s, p) => s + p.amount, 0));
  if (nonCash > total + 1e-9) throw new Error("non-cash-overpay");
  const credit = r2(pays.filter((p) => p.method === "credit").reduce((s, p) => s + p.amount, 0));
  if (credit > 0) {
    if (!customer) throw new Error("credit-needs-customer");
    if (customer.credit + credit > customer.creditLimit + 1e-9) throw new Error("credit-limit");
  }
  return { paid, change: r2(paid - total), credit };
}

/** Register close: variance = counted − (opening + cash sales − cash refunds). */
export function registerVariance(opening: number, cashSales: number, cashRefunds: number, counted: number) {
  const expected = r2(opening + cashSales - cashRefunds);
  return { expected, variance: r2(counted - expected) };
}

export function daysBetween(a: string, b: string) {
  return Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
}
export function nearExpiry(batches: Batch[], today: string, days: number) {
  return batches.filter((b) => b.qty > 0 && b.expiry >= today && daysBetween(today, b.expiry) <= days);
}
export function expired(batches: Batch[], today: string) {
  return batches.filter((b) => b.qty > 0 && b.expiry < today);
}
export function lowStock(products: Product[], batches: Batch[], today: string) {
  return products.filter((p) => p.active && stockOf(batches, p.id, today) <= p.reorder);
}
export function stockValuation(batches: Batch[], today: string) {
  return r2(batches.filter((b) => b.expiry >= today).reduce((s, b) => s + b.qty * b.cost, 0));
}

/** Purchase order status from received vs ordered quantities. */
export type POLine = { productId: string; qty: number; received: number; cost: number };
export type POStatus = "draft" | "ordered" | "partial" | "received" | "cancelled";
export function poStatus(lines: POLine[], current: POStatus): POStatus {
  if (current === "draft" || current === "cancelled") return current;
  const rec = lines.reduce((s, l) => s + l.received, 0);
  if (rec === 0) return "ordered";
  return lines.every((l) => l.received >= l.qty) ? "received" : "partial";
}

/** Online order flow. */
export const ORDER_FLOW = ["pending", "confirmed", "picking", "packed", "out_for_delivery", "delivered"] as const;
export type OrderStatus = (typeof ORDER_FLOW)[number] | "cancelled";
export function nextStatus(s: OrderStatus): OrderStatus | null {
  if (s === "cancelled" || s === "delivered") return null;
  return ORDER_FLOW[ORDER_FLOW.indexOf(s) + 1] ?? null;
}
export function canCancel(s: OrderStatus) {
  return s === "pending" || s === "confirmed" || s === "picking";
}
export function slotAvailable(capacity: number, booked: number) {
  return booked < capacity;
}

// ---- POS extensions (mirrors mostofa-Adnan PosRegister / PosReturn / POS delivery rules) ----

/** Quantity still returnable on an invoice line (sold − already returned). */
export function returnableQty(sold: number, alreadyReturned: number) {
  return r2(Math.max(0, sold - alreadyReturned));
}
/** Refund value for part of a line, at the price actually paid (after promo, discount and VAT). */
export function returnLineValue(lineNet: number, lineQty: number, qty: number) {
  if (qty <= 0) throw new Error("return-qty-zero");
  if (qty > lineQty + 1e-9) throw new Error("exceeds-returnable");
  return r2((lineNet / lineQty) * qty);
}
/** Points earned on a sale are reversed in proportion to the value returned. */
export function pointsToReverse(earned: number, saleTotal: number, returnValue: number) {
  if (!saleTotal) return 0;
  return Math.floor(earned * Math.min(1, returnValue / saleTotal));
}
/** Exchange settlement: positive = customer pays the store, negative = store refunds. */
export function exchangeBalance(exchangeTotal: number, returnValue: number) {
  return r2(exchangeTotal - returnValue);
}

export type DeliveryTier = { from: number; to: number; charge: number };
/** Delivery charge by distance (km): first tier that covers the distance; beyond all tiers = out of coverage. */
export function deliveryCharge(distanceKm: number, tiers: DeliveryTier[]) {
  if (distanceKm < 0) throw new Error("bad-distance");
  const t = [...tiers].sort((a, b) => a.from - b.from).find((x) => x.from <= distanceKm && distanceKm <= x.to);
  if (!t) throw new Error("out-of-coverage");
  return t.charge;
}
export const DELIVERY_FLOW = ["pending", "assigned", "out_for_delivery", "delivered"] as const;
export type DeliveryStatus = (typeof DELIVERY_FLOW)[number];
export function nextDelivery(s: DeliveryStatus): DeliveryStatus | null {
  return DELIVERY_FLOW[DELIVERY_FLOW.indexOf(s) + 1] ?? null;
}
/** A register can be deleted only if it has never been used and has no open session. */
export function canDeleteRegister(hasOpenSession: boolean, sessionCount: number) {
  return !hasOpenSession && sessionCount === 0;
}
/** Session summary by payment method. */
export function sessionSummary(sales: { total: number; pays: Payment[] }[]) {
  const by: Record<string, number> = {};
  sales.forEach((x) => x.pays.forEach((p) => { by[p.method] = r2((by[p.method] ?? 0) + p.amount); }));
  return { count: sales.length, total: r2(sales.reduce((a, x) => a + x.total, 0)), by };
}

// ---- POS parity round 2 (mostofa-Adnan POSController: tiers, bundles, cash in/out, void, credit sale) ----
export type PriceTier = { minQty: number; price: number };
/** Wholesale / quantity tier: the tier with the highest minQty not above qty wins; otherwise the normal price. */
export function tierPrice(price: number, tiers: PriceTier[] | undefined, qty: number) {
  const t = [...(tiers ?? [])].filter((x) => qty >= x.minQty).sort((a, b) => b.minQty - a.minQty)[0];
  return t ? t.price : price;
}
export type Bundle = { id: string; code: string; barcode: string; name: string; price: number; items: { productId: string; qty: number }[]; active: boolean };
/** Bundles sellable = the smallest whole number every component can cover. */
export function bundleStock(b: Bundle, stock: (productId: string) => number) {
  if (!b.items.length) return 0;
  return Math.min(...b.items.map((i) => Math.floor(stock(i.productId) / i.qty)));
}
/** Pack units: scanning a carton barcode adds factor × base units. */
export type PackUnit = { name: string; factor: number; barcode: string };
/** Expected drawer cash with cash in / cash out during the session. */
export function expectedCash(opening: number, cashSales: number, cashRefunds: number, cashIn: number, cashOut: number) {
  return r2(opening + cashSales - cashRefunds + cashIn - cashOut);
}
/** Cash out can never take the drawer below zero. */
export function canCashOut(expected: number, amount: number) {
  return amount > 0 && amount <= expected + 1e-9;
}
/** A sale can be voided only in the session that made it, and only if nothing was returned yet. */
export function canVoid(sale: { sessionId?: string | undefined; returned: boolean; voided?: boolean | undefined; returnedQty?: Record<string, number> | undefined }, openSessionId: string | undefined) {
  return !sale.voided && !sale.returned && !Object.keys(sale.returnedQty ?? {}).length && !!openSessionId && sale.sessionId === openSessionId;
}
/** Credit sale: whatever is not paid now goes to the customer's due (needs a customer). */
export function creditRemainder(due: number, paidNow: number) {
  return r2(Math.max(0, due - paidNow));
}

// ---- Dual POS merge (AleefMart V6.2 Dual POS + mostofa-Adnan POS flow) ----
export const FULFILMENT = ["takeaway", "store_delivery", "aleefmart_delivery", "third_party", "self_delivery"] as const;
export type Fulfilment = (typeof FULFILMENT)[number];
export const FULFILMENT_LABEL: Record<Fulfilment, string> = {
  takeaway: "Take Away / Counter", store_delivery: "Store Delivery", aleefmart_delivery: "AleefMart Delivery", third_party: "3rd Party Delivery", self_delivery: "Self Delivery",
};
export const isDelivery = (f: Fulfilment) => f !== "takeaway";
/** Payment tenders allowed by the Dual POS. */
export const TENDERS = ["cash", "card", "bank", "bkash", "wallet", "qr", "cod", "credit"] as const;
/** Wallet tender needs a customer and cannot exceed the wallet; COD only for delivery orders. */
export function checkTenders(pays: Payment[], opts: { wallet: number; hasCustomer: boolean; delivery: boolean }) {
  const sum = (m: Payment["method"]) => pays.filter((p) => p.method === m).reduce((a, p) => a + p.amount, 0);
  if (sum("wallet") > 0 && !opts.hasCustomer) throw new Error("wallet-needs-customer");
  if (sum("wallet") > opts.wallet + 1e-9) throw new Error("wallet-insufficient");
  if (sum("cod") > 0 && !opts.delivery) throw new Error("cod-only-for-delivery");
}
/** Cashier manual loyalty: needs the permission, a reason, and stays within the daily cap. */
export function manualLoyaltyAllowed(points: number, opts: { enabled: boolean; cap: number; usedToday: number; reason: string }) {
  if (points <= 0) return true;
  if (!opts.enabled) throw new Error("manual-loyalty-disabled");
  if (!opts.reason.trim()) throw new Error("manual-loyalty-reason-required");
  if (opts.usedToday + points > opts.cap) throw new Error("manual-loyalty-daily-cap");
  return true;
}
/** Offline queue: syncing a UUID that was already synced replays the old result, never duplicates. */
export function syncOnce(synced: string[], uuid: string) {
  return synced.includes(uuid) ? { synced, duplicate: true } : { synced: [...synced, uuid], duplicate: false };
}
