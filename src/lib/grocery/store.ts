import { useCallback, useEffect, useState } from "react";
import {
  applyPicks, bundleStock, checkTenders, isDelivery, manualLoyaltyAllowed, syncOnce, type Fulfilment, cartTotals, creditRemainder, stockOf, deliveryCharge, earnPoints, exchangeBalance, fefoAllocate, pointsToReverse, poStatus, redeem, returnableQty, returnLineValue, settle,
  type Batch, type Bundle, type DeliveryStatus, type DeliveryTier, type CartLine, type Customer, type Movement, type OrderStatus, type Payment, type POLine, type POStatus, type Product, type Promo, type StaffRole,
} from "./engine";

export type Sale = { id: string; at: string; lines: { productId: string; name?: string; qty: number; net: number; cost: number; picks: { batchId: string; qty: number }[] }[]; total: number; vat: number; discount: number; pays: Payment[]; customerId?: string | undefined; pointsUsed: number; pointsEarned: number; cashier: StaffRole; returned: boolean;
  registerId?: string | undefined; sessionId?: string | undefined; orderType?: "takeaway" | "home_delivery"; shipping?: number; returnedQty?: Record<string, number>; voided?: boolean; editedFrom?: string; note?: string; fulfilment?: Fulfilment; manual?: boolean; stockPosted?: boolean; uuid?: string; synced?: boolean; manualPoints?: number;
  delivery?: { name: string; phone: string; address: string; area: string; distanceKm: number; status: DeliveryStatus; rider?: string | undefined; mode?: Fulfilment } | undefined; exchangeOf?: string };
export type PosRegister = { id: string; name: string; status: "active" | "inactive" };
export type Session = { id: string; registerId: string; openedAt: string; closedAt?: string; opening: number; expected?: number; counted?: number; cashIn?: number; cashOut?: number; note?: string; variance?: number; status: "open" | "closed"; role: StaffRole };
export type SaleReturn = { id: string; at: string; saleId?: string | undefined; items: { productId: string; qty: number; value: number }[]; value: number; exchangeSaleId?: string | undefined; balance: number; mode: "cash" | "wallet"; customerId?: string | undefined; pointsReversed: number; pointsRestored: number };
export type Supplier = { id: string; name: string; phone: string; payable: number };
export type PO = { id: string; supplierId: string; status: POStatus; lines: POLine[]; at: string };
export type OnlineOrder = { id: string; customer: string; slot: string; total: number; status: OrderStatus; substitution?: string | undefined };
export type Hold = { id: string; at: string; note: string; customerId?: string | undefined; cart: CartLine[]; type?: "hold" | "draft" | "quotation"; total?: number };
export type ManualItem = { id: string; name: string; price: number; vatPct: number; category: string; sku: string; affectsStock: boolean; linkedProductId?: string | undefined };
export type CashTx = { id: string; at: string; sessionId: string; type: "in" | "out"; amount: number; reason: string };
export type Register = { registerId?: string; sessionId?: string; cashIn?: number; cashOut?: number; open: boolean; opening: number; cashSales: number; cashRefunds: number; history: { at: string; expected: number; counted: number; variance: number }[] };
export type GroceryState = {
  products: Product[]; batches: Batch[]; moves: Movement[]; promos: Promo[]; customers: Customer[]; suppliers: Supplier[];
  pos: PO[]; sales: Sale[]; orders: OnlineOrder[]; register: Register; role: StaffRole; earnPct: number; nearDays: number; slots: { id: string; label: string; capacity: number }[];
  registers: PosRegister[]; sessions: Session[]; returns: SaleReturn[]; deliveryTiers: DeliveryTier[]; managerPin: string; bundles: Bundle[]; holds: Hold[]; cashTxs: CashTx[]; autoPrint: boolean;
  manualItems: ManualItem[]; riders: { id: string; name: string; type: string }[]; offline: boolean; syncedUuids: string[];
  manualLoyalty: { enabled: boolean; cap: number; log: { at: string; points: number; reason: string; saleId: string }[] };
};

const d = (offset: number) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);
export const today = () => new Date().toISOString().slice(0, 10);
const P = (id: string, name: string, category: string, brand: string, unit: Product["unit"], price: number, cost: number, vatPct: number, barcode: string, weighable = false): Product =>
  ({ id, sku: id.toUpperCase(), barcode, name, category, brand, unit, price, cost, mrp: Math.round(price * 1.08), vatPct, vatInclusive: false, reorder: 10, weighable, active: true });

export function seed(): GroceryState {
  const products = [
    P("rice-mini", "Miniket Rice", "Staples", "ACI", "kg", 78, 66, 0, "8941100500011", true),
    P("dal-masur", "Masur Dal", "Staples", "Pran", "kg", 135, 115, 0, "8941100500028", true),
    P("oil-soy-5", "Soybean Oil 5L", "Staples", "Teer", "pcs", 870, 800, 5, "8941100500035"),
    P("milk-1l", "Pasteurised Milk 1L", "Dairy", "Aarong", "pcs", 95, 82, 0, "8941100500042"),
    P("egg-12", "Farm Eggs (12)", "Dairy", "Local", "pack", 150, 128, 0, "8941100500059"),
    P("tea-400", "Black Tea 400g", "Beverages", "Ispahani", "pcs", 260, 215, 5, "8941100500066"),
    P("soap-100", "Bath Soap 100g", "Household", "Lux", "pcs", 65, 50, 7.5, "8941100500073"),
    P("noodle-8", "Instant Noodles (8)", "Snacks", "Mr. Noodles", "pack", 160, 130, 5, "8941100500080"),
  ];
  const meta: Record<string, [string, string, string]> = { Staples: ["Rice & Pulses", "ACI Ltd", "ACI Distribution"], Dairy: ["Milk & Eggs", "Aarong Dairy", "Pran Foods Ltd"], Beverages: ["Tea & Coffee", "Ispahani", "ACI Distribution"], Household: ["Personal care", "Unilever", "ACI Distribution"], Snacks: ["Noodles", "Nestlé", "Pran Foods Ltd"] };
  products.forEach((p) => { const x = meta[p.category]; if (x) { p.sub = x[0]; p.company = x[1]; p.supplier = x[2]; } });
  const rice = products.find((p) => p.id === "rice-mini");
  const soap = products.find((p) => p.id === "soap-100");
  if (rice) rice.tiers = [{ minQty: 10, price: 75 }, { minQty: 25, price: 73 }];
  if (soap) soap.packs = [{ name: "Carton (12)", factor: 12, barcode: "8941100500974" }];
  const batches: Batch[] = products.flatMap((p, i) => [
    { id: `${p.id}-A`, productId: p.id, qty: 20 + i * 3, cost: p.cost, expiry: d(p.category === "Dairy" ? 5 : 120), received: d(-10) },
    { id: `${p.id}-B`, productId: p.id, qty: i % 3 === 0 ? 4 : 15, cost: p.cost, expiry: d(p.category === "Dairy" ? -1 : 300), received: d(-3) },
  ]);
  return {
    products, batches, moves: [], sales: [],
    promos: [
      { id: "pr1", name: "Dairy buy 2 get 1", kind: "bogo", value: 0, buy: 2, get: 1, scope: "category", target: "Dairy", from: d(-5), to: d(25), active: true },
      { id: "pr2", name: "Tea 10% off", kind: "percent", value: 10, scope: "product", target: "tea-400", from: d(-5), to: d(25), active: true },
    ],
    customers: [
      { id: "c1", name: "Rahim Uddin", phone: "01711000001", points: 2500, credit: 0, creditLimit: 5000 },
      { id: "c2", name: "Nusrat Jahan", phone: "01811000002", points: 800, credit: 1200, creditLimit: 2000 },
    ],
    suppliers: [
      { id: "s1", name: "ACI Distribution", phone: "01911000003", payable: 0 },
      { id: "s2", name: "Pran Foods Ltd", phone: "01611000004", payable: 0 },
    ],
    pos: [],
    orders: [
      { id: "ON-1001", customer: "Karim (Zindabazar)", slot: "sl1", total: 1240, status: "pending" },
      { id: "ON-1002", customer: "Shila (Amberkhana)", slot: "sl2", total: 680, status: "picking", substitution: "Milk 1L → Milk 500ml ×2" },
    ],
    slots: [{ id: "sl1", label: "Today 10:00–12:00", capacity: 3 }, { id: "sl2", label: "Today 16:00–18:00", capacity: 2 }, { id: "sl3", label: "Tomorrow 10:00–12:00", capacity: 4 }],
    register: { open: false, opening: 0, cashSales: 0, cashRefunds: 0, history: [] },
    role: "owner", earnPct: 1, nearDays: 7,
    registers: [{ id: "reg1", name: "Counter 1", status: "active" }, { id: "reg2", name: "Counter 2 (Express)", status: "active" }],
    sessions: [], returns: [], managerPin: "1234", holds: [], cashTxs: [], autoPrint: false,
    manualItems: [], offline: false, syncedUuids: [], manualLoyalty: { enabled: true, cap: 5000, log: [] },
    riders: [{ id: "r1", name: "Sohel (store rider)", type: "Store" }, { id: "r2", name: "AleefMart Fleet", type: "AleefMart" }, { id: "r3", name: "Pathao Courier", type: "3rd party" }],
    bundles: [{ id: "bd1", code: "BND-BREAKFAST", barcode: "8941100509991", name: "Breakfast pack (milk + eggs + tea)", price: 470, active: true, items: [{ productId: "milk-1l", qty: 1 }, { productId: "egg-12", qty: 1 }, { productId: "tea-400", qty: 1 }] }],
    deliveryTiers: [{ from: 0, to: 3, charge: 40 }, { from: 3, to: 8, charge: 80 }, { from: 8, to: 15, charge: 150 }],
  };
}

const KEY = "aleefshop-grocery-store-v4";
let n = 0;
export const uid = (p: string) => `${p}-${Date.now().toString(36)}${(n++).toString(36)}`;

export const BUNDLE = "bundle:";
/** Products plus active bundles as sellable catalog rows (bundle VAT 0, price = bundle price). */
export function catalog(s: GroceryState): Product[] {
  return [...s.products, ...s.bundles.filter((b) => b.active).map((b): Product => ({
    id: BUNDLE + b.id, sku: b.code, barcode: b.barcode, name: `📦 ${b.name}`, category: "Bundles", brand: "", unit: "pack", price: b.price,
    cost: b.items.reduce((a, i) => a + (s.products.find((p) => p.id === i.productId)?.cost ?? 0) * i.qty, 0), mrp: b.price, vatPct: 0, vatInclusive: false, reorder: 0, weighable: false, active: true })),
    ...s.manualItems.map((mi): Product => ({ id: MANUAL + mi.id, sku: mi.sku || mi.id, barcode: "", name: `✍ ${mi.name}`, category: mi.category || "Manual", brand: "", unit: "pcs", price: mi.price, cost: 0, mrp: mi.price, vatPct: mi.vatPct, vatInclusive: false, reorder: 0, weighable: false, active: true }))];
}

/** Later reconciliation of a no-stock manual line: separate adjustment, original invoice untouched. */
export function reconcileManual(s: GroceryState, saleId: string, productId: string): GroceryState {
  const sale = s.sales.find((x) => x.id === saleId);
  if (!sale || sale.voided) throw new Error("sale-not-found");
  if (sale.stockPosted !== false || s.moves.some((m) => m.ref === `Manual sale reconciliation ${sale.id}`)) throw new Error("already-posted");
  if (sale.returned || Object.keys(sale.returnedQty ?? {}).length) throw new Error("cannot-reconcile-returned-sale");
  if (!s.products.some((p) => p.id === productId && p.active)) throw new Error("unknown-product");
  const t = today(); let batches = s.batches; const moves: Movement[] = [];
  sale.lines.filter((l) => l.productId.startsWith(MANUAL) && !l.picks.length).forEach((l) => {
    const pk = fefoAllocate(batches, productId, l.qty, t); batches = applyPicks(batches, pk, -1);
    pk.forEach((p) => moves.push({ id: uid("mv"), at: new Date().toISOString(), productId, batchId: p.batchId, qty: -p.qty, type: "adjustment", ref: `Manual sale reconciliation ${sale.id}` }));
  });
  return { ...s, batches, moves: [...moves, ...s.moves] };
}

export function syncSale(s: GroceryState, uuid: string): { state: GroceryState; duplicate: boolean } {
  if (!s.sales.some((sale) => sale.uuid === uuid)) throw new Error("sale-not-found");
  const r = syncOnce(s.syncedUuids, uuid);
  return { duplicate: r.duplicate, state: { ...s, syncedUuids: r.synced, sales: s.sales.map((x) => (x.uuid === uuid ? { ...x, synced: true } : x)) } };
}
export const MANUAL = "manual:";
export function sellable(s: GroceryState, id: string, t = today()) {
  if (id.startsWith(MANUAL)) { const mi = s.manualItems.find((x) => MANUAL + x.id === id); return mi?.affectsStock && mi.linkedProductId ? stockOf(s.batches, mi.linkedProductId, t) : Number.POSITIVE_INFINITY; }
  if (!id.startsWith(BUNDLE)) return stockOf(s.batches, id, t);
  const b = s.bundles.find((x) => BUNDLE + x.id === id);
  return b ? bundleStock(b, (pid) => stockOf(s.batches, pid, t)) : 0;
}
function allocate(s: GroceryState, batches: Batch[], productId: string, qty: number, t: string): { batchId: string; qty: number; cost: number }[] {
  if (productId.startsWith(MANUAL)) { const mi = s.manualItems.find((x) => MANUAL + x.id === productId); return mi?.affectsStock && mi.linkedProductId ? fefoAllocate(batches, mi.linkedProductId, qty, t) : []; }
  if (!productId.startsWith(BUNDLE)) return fefoAllocate(batches, productId, qty, t);
  const b = s.bundles.find((x) => BUNDLE + x.id === productId);
  if (!b) throw new Error("unknown-bundle");
  let work = batches; const all: { batchId: string; qty: number; cost: number }[] = [];
  for (const i of b.items) { const pk = fefoAllocate(work, i.productId, i.qty * qty, t); work = applyPicks(work, pk, -1); all.push(...pk); }
  return all;
}
const batchProduct = (s: GroceryState, batchId: string, fallback: string) => s.batches.find((b) => b.id === batchId)?.productId ?? fallback;

export function checkout(s: GroceryState, cart: CartLine[], opts: { cartDiscount: number; pays: Payment[]; customerId?: string | undefined; pointsRequested: number; creditSale?: boolean; note?: string; editedFrom?: string; fulfilment?: Fulfilment; manualPoints?: number; manualReason?: string; delivery?: Omit<NonNullable<Sale["delivery"]>, "status"> | undefined }): { state: GroceryState; sale: Sale; change: number } {
  if (!s.register.open) throw new Error("register-closed");
  const t = today();
  const totals = cartTotals(cart, catalog(s), s.promos, t, opts.cartDiscount);
  const customer = s.customers.find((c) => c.id === opts.customerId);
  const r = customer ? redeem(customer.points, opts.pointsRequested, totals.total) : { points: 0, value: 0 };
  const shipping = opts.delivery ? deliveryCharge(opts.delivery.distanceKm, s.deliveryTiers) : 0;
  const fulfilment: Fulfilment = opts.fulfilment ?? (opts.delivery ? "store_delivery" : "takeaway");
  if (isDelivery(fulfilment) && !opts.delivery) throw new Error("delivery-details-required");
  if (opts.delivery && (!opts.delivery.name || !opts.delivery.phone || !opts.delivery.address)) throw new Error("delivery-details-required");
  const due = Math.round((totals.total - r.value + shipping) * 100) / 100;
  let pays = opts.pays.filter((p) => p.amount > 0);
  if (opts.creditSale) {
    if (!customer) throw new Error("credit-sale-needs-customer");
    const rest = creditRemainder(due, pays.reduce((a, p) => a + p.amount, 0));
    if (rest > 0) pays = [...pays, { method: "credit", amount: rest }];
  }
  checkTenders(pays, { wallet: customer?.wallet ?? 0, hasCustomer: !!customer, delivery: isDelivery(fulfilment) });
  const mp = opts.manualPoints ?? 0;
  if (mp > 0) {
    if (!customer) throw new Error("manual-loyalty-needs-customer");
    const used = s.manualLoyalty.log.filter((x) => x.at.slice(0, 10) === t).reduce((a, x) => a + x.points, 0);
    manualLoyaltyAllowed(mp, { enabled: s.manualLoyalty.enabled, cap: s.manualLoyalty.cap, usedToday: used, reason: opts.manualReason ?? "" });
  }
  const st = settle(due, pays, customer);
  let batches = s.batches;
  const id = uid("INV");
  const moves: Movement[] = [];
  const lines = totals.lines.map((l) => {
    const picks = allocate(s, batches, l.productId, l.qty, t);
    batches = applyPicks(batches, picks, -1);
    picks.forEach((p) => moves.push({ id: uid("mv"), at: new Date().toISOString(), productId: batchProduct(s, p.batchId, l.productId), batchId: p.batchId, qty: -p.qty, type: "sale", ref: id }));
    return { productId: l.productId, name: l.name, qty: l.qty, net: l.net, cost: picks.reduce((x, p) => x + p.qty * p.cost, 0), picks };
  });
  const walletPaid = pays.filter((p) => p.method === "wallet").reduce((a, p) => a + p.amount, 0);
  const codDue = pays.filter((p) => p.method === "cod").reduce((a, p) => a + p.amount, 0);
  const earned = customer ? earnPoints(due - st.credit - codDue - walletPaid, s.earnPct) + mp : 0;
  const manual = cart.some((l) => l.productId.startsWith(MANUAL));
  const stockPosted = !lines.some((l) => l.productId.startsWith(MANUAL) && !l.picks.length);
  const cashIn = pays.filter((p) => p.method === "cash").reduce((x, p) => x + p.amount, 0) - st.change;
  const sale: Sale = { id, at: new Date().toISOString(), lines, total: due, vat: totals.vat, discount: totals.discount, pays, note: opts.note ?? "", fulfilment, manual, stockPosted, manualPoints: mp, uuid: uid("UUID"), synced: !s.offline, ...(opts.editedFrom ? { editedFrom: opts.editedFrom } : {}), customerId: customer?.id, pointsUsed: r.points, pointsEarned: earned, cashier: s.role, returned: false,
    registerId: s.register.registerId, sessionId: s.register.sessionId, orderType: opts.delivery ? "home_delivery" : "takeaway", shipping, returnedQty: {},
    delivery: opts.delivery ? { ...opts.delivery, status: "pending", mode: fulfilment } : undefined };
  return {
    sale, change: st.change,
    state: {
      ...s, batches, moves: [...moves, ...s.moves], sales: [sale, ...s.sales],
      customers: s.customers.map((c) => (c.id === customer?.id ? { ...c, points: c.points - r.points + earned, credit: c.credit + st.credit, wallet: (c.wallet ?? 0) - walletPaid } : c)),
      manualLoyalty: mp > 0 ? { ...s.manualLoyalty, log: [{ at: new Date().toISOString(), points: mp, reason: opts.manualReason ?? "", saleId: id }, ...s.manualLoyalty.log] } : s.manualLoyalty,
      register: { ...s.register, cashSales: s.register.cashSales + cashIn },
    },
  };
}

export function refund(s: GroceryState, saleId: string): GroceryState {
  const sale = s.sales.find((x) => x.id === saleId);
  if (!sale || sale.voided || sale.returned || Object.keys(sale.returnedQty ?? {}).length) throw new Error("not-refundable");
  let batches = s.batches;
  const moves: Movement[] = [];
  sale.lines.forEach((l) => { batches = applyPicks(batches, l.picks, 1); l.picks.forEach((p) => moves.push({ id: uid("mv"), at: new Date().toISOString(), productId: l.productId, batchId: p.batchId, qty: p.qty, type: "return", ref: sale.id })); });
  const cash = sale.pays.filter((p) => p.method === "cash").reduce((x, p) => x + p.amount, 0);
  const credit = sale.pays.filter((p) => p.method === "credit").reduce((x, p) => x + p.amount, 0);
  return {
    ...s, batches, moves: [...moves, ...s.moves],
    sales: s.sales.map((x) => (x.id === saleId ? { ...x, returned: true, returnedQty: Object.fromEntries(x.lines.map((l) => [l.productId, l.qty])) } : x)),
    customers: s.customers.map((c) => (c.id === sale.customerId ? { ...c, points: c.points + sale.pointsUsed - sale.pointsEarned, credit: Math.max(0, c.credit - credit) } : c)),
    register: { ...s.register, cashRefunds: s.register.cashRefunds + Math.min(cash, sale.total) },
  };
}

/** Void a sale in the same open session: stock back to its batches, points/credit reversed, drawer cash out. */
export function voidSale(s: GroceryState, saleId: string): GroceryState {
  const sale = s.sales.find((x) => x.id === saleId);
  if (!sale) throw new Error("sale-not-found");
  if (sale.voided || sale.returned || Object.keys(sale.returnedQty ?? {}).length) throw new Error("cannot-void-returned-sale");
  if (!s.register.open || sale.sessionId !== s.register.sessionId) throw new Error("void-only-in-same-open-session");
  const c = s.customers.find((x) => x.id === sale.customerId);
  if (c && c.points + sale.pointsUsed < sale.pointsEarned) throw new Error("points-already-spent");
  let batches = s.batches; const moves: Movement[] = []; const now = new Date().toISOString();
  sale.lines.forEach((l) => { batches = applyPicks(batches, l.picks, 1); l.picks.forEach((p) => moves.push({ id: uid("mv"), at: now, productId: batchProduct(s, p.batchId, l.productId), batchId: p.batchId, qty: p.qty, type: "return", ref: `VOID ${sale.id}` })); });
  const sum = (m: Payment["method"]) => sale.pays.filter((p) => p.method === m).reduce((a, p) => a + p.amount, 0);
  const cashKept = Math.max(0, sum("cash") - Math.max(0, sale.pays.reduce((a, p) => a + p.amount, 0) - sale.total));
  return { ...s, batches, moves: [...moves, ...s.moves],
    sales: s.sales.map((x) => (x.id === saleId ? { ...x, voided: true } : x)),
    customers: s.customers.map((x) => (x.id === sale.customerId ? { ...x, points: x.points + sale.pointsUsed - sale.pointsEarned, credit: Math.max(0, x.credit - sum("credit")), wallet: (x.wallet ?? 0) + sum("wallet") } : x)),
    register: { ...s.register, cashSales: s.register.cashSales - cashKept } };
}

export function cashMove(s: GroceryState, type: "in" | "out", amount: number, reason: string, expected: number): GroceryState {
  if (!s.register.open || !s.register.sessionId) throw new Error("register-closed");
  if (!(amount > 0)) throw new Error("amount-must-be-positive");
  if (type === "out" && amount > expected + 1e-9) throw new Error("not-enough-cash-in-drawer");
  return { ...s, cashTxs: [{ id: uid("CT"), at: new Date().toISOString(), sessionId: s.register.sessionId, type, amount, reason }, ...s.cashTxs],
    register: { ...s.register, cashIn: (s.register.cashIn ?? 0) + (type === "in" ? amount : 0), cashOut: (s.register.cashOut ?? 0) + (type === "out" ? amount : 0) } };
}

export function openSession(s: GroceryState, registerId: string, opening: number): GroceryState {
  if (s.register.open) throw new Error("session-already-open");
  const reg = s.registers.find((r) => r.id === registerId);
  if (!reg || reg.status !== "active") throw new Error("register-inactive");
  if (opening < 0) throw new Error("bad-opening");
  const id = uid("SES");
  return { ...s, sessions: [{ id, registerId, openedAt: new Date().toISOString(), opening, status: "open", role: s.role }, ...s.sessions],
    register: { ...s.register, open: true, registerId, sessionId: id, opening, cashSales: 0, cashRefunds: 0, cashIn: 0, cashOut: 0 } };
}

export function closeSession(s: GroceryState, counted: number, expected: number, variance: number, note = ""): GroceryState {
  return { ...s,
    sessions: s.sessions.map((x) => (x.id === s.register.sessionId ? { ...x, status: "closed", closedAt: new Date().toISOString(), counted, expected, variance, note, cashIn: s.register.cashIn ?? 0, cashOut: s.register.cashOut ?? 0 } : x)),
    register: { open: false, opening: 0, cashSales: 0, cashRefunds: 0, history: [{ at: new Date().toISOString(), counted, expected, variance }, ...s.register.history] } };
}

export type ReturnInput = { saleId?: string | undefined; items: { productId: string; qty: number }[]; exchange: CartLine[]; mode: "cash" | "wallet"; customerId?: string | undefined; managerPin?: string | undefined };

/** Partial return / exchange against an invoice, or a manager-approved direct return without invoice. */
export function processReturn(s: GroceryState, inp: ReturnInput): { state: GroceryState; ret: SaleReturn } {
  const t = today(); const now = new Date().toISOString();
  const sale = inp.saleId ? s.sales.find((x) => x.id === inp.saleId) : undefined;
  if (inp.saleId && !sale) throw new Error("invoice-not-found");
  if (sale?.voided) throw new Error("invoice-voided");
  const customerId = sale ? sale.customerId : inp.customerId;
  if (sale && inp.customerId && sale.customerId !== inp.customerId) throw new Error("walk-in-invoice-customer-mismatch");
  if (!sale) {
    if (!customerId) throw new Error("direct-return-needs-customer");
    if (inp.managerPin !== s.managerPin) throw new Error("manager-pin-required");
  }
  const items = inp.items.filter((i) => i.qty > 0);
  if (!items.length) throw new Error("return-cart-empty");
  let batches = s.batches; const moves: Movement[] = []; const id = uid("RET");
  const returnedQty = { ...(sale?.returnedQty ?? {}) };
  const priced = items.map((it) => {
    let value: number;
    if (sale) {
      const line = sale.lines.find((l) => l.productId === it.productId);
      if (!line) throw new Error("item-not-on-invoice");
      const avail = returnableQty(line.qty, returnedQty[it.productId] ?? 0);
      if (it.qty > avail + 1e-9) throw new Error(`exceeds-returnable:${avail}`);
      value = returnLineValue(line.net, line.qty, it.qty);
      returnedQty[it.productId] = (returnedQty[it.productId] ?? 0) + it.qty;
      let left = it.qty; const back: { batchId: string; qty: number }[] = [];
      for (const pk of line.picks) { if (left <= 0) break; const q = Math.min(pk.qty, left); back.push({ batchId: pk.batchId, qty: q }); left -= q; }
      batches = applyPicks(batches, back, 1);
      back.forEach((b) => moves.push({ id: uid("mv"), at: now, productId: it.productId, batchId: b.batchId, qty: b.qty, type: "return", ref: id }));
    } else {
      const p = s.products.find((x) => x.id === it.productId);
      if (!p) throw new Error("unknown-product");
      value = Math.round(p.price * it.qty * 100) / 100;
      const b = batches.filter((x) => x.productId === p.id && x.expiry >= t).sort((a, c) => c.expiry.localeCompare(a.expiry))[0];
      if (b) batches = applyPicks(batches, [{ batchId: b.id, qty: it.qty }], 1);
      else { const nb = { id: uid("B"), productId: p.id, qty: it.qty, cost: p.cost, expiry: t, received: t }; batches = [...batches, nb]; }
      moves.push({ id: uid("mv"), at: now, productId: p.id, batchId: b?.id ?? "new", qty: it.qty, type: "return", ref: id });
    }
    return { ...it, value };
  });
  const value = Math.round(priced.reduce((a, x) => a + x.value, 0) * 100) / 100;
  if (value <= 0) throw new Error("return-total-zero");

  let exSale: Sale | undefined;
  if (inp.exchange.length) {
    const ex = cartTotals(inp.exchange, catalog(s), s.promos, t, 0);
    const exId = uid("INV");
    const lines = ex.lines.map((l) => {
      const picks = allocate(s, batches, l.productId, l.qty, t);
      batches = applyPicks(batches, picks, -1);
      picks.forEach((pk) => moves.push({ id: uid("mv"), at: now, productId: l.productId, batchId: pk.batchId, qty: -pk.qty, type: "sale", ref: exId }));
      return { productId: l.productId, name: l.name, qty: l.qty, net: l.net, cost: picks.reduce((x, pk) => x + pk.qty * pk.cost, 0), picks };
    });
    exSale = { id: exId, at: now, lines, total: ex.total, vat: ex.vat, discount: ex.discount, pays: [], customerId, pointsUsed: 0, pointsEarned: 0, cashier: s.role, returned: false, registerId: s.register.registerId, sessionId: s.register.sessionId, orderType: "takeaway", shipping: 0, returnedQty: {}, exchangeOf: id };
  }
  const balance = exchangeBalance(exSale?.total ?? 0, value);
  const customer = s.customers.find((c) => c.id === customerId);
  if ((balance !== 0 && inp.mode === "cash") || balance > 0) { if (!s.register.open) throw new Error("open-register-required-for-cash"); }
  if (balance < 0 && inp.mode === "wallet" && !customer) throw new Error("store-credit-needs-customer");
  if (exSale && balance > 0) exSale.pays = [{ method: "cash", amount: balance }];

  // Loyalty: reverse earned points proportionally; restore redeemed points proportionally.
  const reversed = sale && customer ? pointsToReverse(sale.pointsEarned, sale.total, value) : 0;
  const restored = sale ? pointsToReverse(sale.pointsUsed, sale.total, value) : 0;
  if (customer && customer.points + restored < reversed) throw new Error("points-already-spent");
  // Refund first settles any customer credit (due) on that invoice.
  const saleCredit = sale ? sale.pays.filter((p) => p.method === "credit").reduce((a, p) => a + p.amount, 0) : 0;
  const refundAmt = Math.max(0, -balance);
  const offsetDue = customer ? Math.min(refundAmt, saleCredit, customer.credit) : 0;
  const payout = Math.round((refundAmt - offsetDue) * 100) / 100;

  const ret: SaleReturn = { id, at: now, saleId: sale?.id, items: priced, value, exchangeSaleId: exSale?.id, balance, mode: inp.mode, customerId, pointsReversed: reversed, pointsRestored: restored };
  const fully = sale ? sale.lines.every((l) => (returnedQty[l.productId] ?? 0) >= l.qty - 1e-9) : false;
  return {
    ret,
    state: {
      ...s, batches, moves: [...moves, ...s.moves], returns: [ret, ...s.returns],
      sales: [...(exSale ? [exSale] : []), ...s.sales.map((x) => (sale && x.id === sale.id ? { ...x, returnedQty, returned: fully } : x))],
      customers: s.customers.map((c) => (c.id === customer?.id ? { ...c, points: c.points - reversed + restored, credit: c.credit - offsetDue, wallet: (c.wallet ?? 0) + (inp.mode === "wallet" ? payout : 0) } : c)),
      register: { ...s.register,
        cashSales: s.register.cashSales + (balance > 0 ? balance : 0),
        cashRefunds: s.register.cashRefunds + (inp.mode === "cash" ? payout : 0) },
    },
  };
}

export function receivePO(s: GroceryState, poId: string, qtys: Record<string, number>, expiry: string): GroceryState {
  const po = s.pos.find((p) => p.id === poId);
  if (!po || po.status === "draft" || po.status === "cancelled" || po.status === "received") throw new Error("po-not-receivable");
  const newBatches: Batch[] = []; const moves: Movement[] = []; let value = 0;
  const lines = po.lines.map((l) => {
    const q = Math.min(Math.max(0, qtys[l.productId] ?? 0), l.qty - l.received);
    if (q > 0) {
      const b: Batch = { id: uid("B"), productId: l.productId, qty: q, cost: l.cost, expiry, received: today() };
      newBatches.push(b); value += q * l.cost;
      moves.push({ id: uid("mv"), at: new Date().toISOString(), productId: l.productId, batchId: b.id, qty: q, type: "purchase", ref: po.id });
    }
    return { ...l, received: l.received + q };
  });
  return {
    ...s, batches: [...s.batches, ...newBatches], moves: [...moves, ...s.moves],
    pos: s.pos.map((p) => (p.id === poId ? { ...p, lines, status: poStatus(lines, p.status) } : p)),
    suppliers: s.suppliers.map((x) => (x.id === po.supplierId ? { ...x, payable: x.payable + value } : x)),
  };
}

export function useGrocery() {
  const [state, setState] = useState<GroceryState>(seed);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const raw = [KEY, "aleefshop-grocery-store-v3", "aleefshop-grocery-store-v2", "aleefshop-grocery-store-v1"].map((k) => localStorage.getItem(k)).find(Boolean);
      if (raw) setState({ ...seed(), ...JSON.parse(raw) });
    } catch { /* demo */ }
    setReady(true);
  }, []);
  useEffect(() => { if (ready) localStorage.setItem(KEY, JSON.stringify(state)); }, [state, ready]);
  const reset = useCallback(() => setState(seed()), []);
  return { state, setState, reset };
}
