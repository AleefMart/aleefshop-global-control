import { useCallback, useEffect, useState } from "react";
import {
  applyPicks, cartTotals, earnPoints, fefoAllocate, poStatus, redeem, settle,
  type Batch, type CartLine, type Customer, type Movement, type OrderStatus, type Payment, type POLine, type POStatus, type Product, type Promo, type StaffRole,
} from "./engine";

export type Sale = { id: string; at: string; lines: { productId: string; qty: number; net: number; cost: number; picks: { batchId: string; qty: number }[] }[]; total: number; vat: number; discount: number; pays: Payment[]; customerId?: string | undefined; pointsUsed: number; pointsEarned: number; cashier: StaffRole; returned: boolean };
export type Supplier = { id: string; name: string; phone: string; payable: number };
export type PO = { id: string; supplierId: string; status: POStatus; lines: POLine[]; at: string };
export type OnlineOrder = { id: string; customer: string; slot: string; total: number; status: OrderStatus; substitution?: string | undefined };
export type Register = { open: boolean; opening: number; cashSales: number; cashRefunds: number; history: { at: string; expected: number; counted: number; variance: number }[] };
export type GroceryState = {
  products: Product[]; batches: Batch[]; moves: Movement[]; promos: Promo[]; customers: Customer[]; suppliers: Supplier[];
  pos: PO[]; sales: Sale[]; orders: OnlineOrder[]; register: Register; role: StaffRole; earnPct: number; nearDays: number; slots: { id: string; label: string; capacity: number }[];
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
  };
}

const KEY = "aleefshop-grocery-store-v1";
let n = 0;
export const uid = (p: string) => `${p}-${Date.now().toString(36)}${(n++).toString(36)}`;

export function checkout(s: GroceryState, cart: CartLine[], opts: { cartDiscount: number; pays: Payment[]; customerId?: string | undefined; pointsRequested: number }): { state: GroceryState; sale: Sale; change: number } {
  if (!s.register.open) throw new Error("register-closed");
  const t = today();
  const totals = cartTotals(cart, s.products, s.promos, t, opts.cartDiscount);
  const customer = s.customers.find((c) => c.id === opts.customerId);
  const r = customer ? redeem(customer.points, opts.pointsRequested, totals.total) : { points: 0, value: 0 };
  const due = Math.round((totals.total - r.value) * 100) / 100;
  const st = settle(due, opts.pays, customer);
  let batches = s.batches;
  const id = uid("INV");
  const moves: Movement[] = [];
  const lines = totals.lines.map((l) => {
    const picks = fefoAllocate(batches, l.productId, l.qty, t);
    batches = applyPicks(batches, picks, -1);
    picks.forEach((p) => moves.push({ id: uid("mv"), at: new Date().toISOString(), productId: l.productId, batchId: p.batchId, qty: -p.qty, type: "sale", ref: id }));
    return { productId: l.productId, qty: l.qty, net: l.net, cost: picks.reduce((x, p) => x + p.qty * p.cost, 0), picks };
  });
  const earned = customer ? earnPoints(due - st.credit, s.earnPct) : 0;
  const cashIn = opts.pays.filter((p) => p.method === "cash").reduce((x, p) => x + p.amount, 0) - st.change;
  const sale: Sale = { id, at: new Date().toISOString(), lines, total: due, vat: totals.vat, discount: totals.discount, pays: opts.pays, customerId: customer?.id, pointsUsed: r.points, pointsEarned: earned, cashier: s.role, returned: false };
  return {
    sale, change: st.change,
    state: {
      ...s, batches, moves: [...moves, ...s.moves], sales: [sale, ...s.sales],
      customers: s.customers.map((c) => (c.id === customer?.id ? { ...c, points: c.points - r.points + earned, credit: c.credit + st.credit } : c)),
      register: { ...s.register, cashSales: s.register.cashSales + cashIn },
    },
  };
}

export function refund(s: GroceryState, saleId: string): GroceryState {
  const sale = s.sales.find((x) => x.id === saleId);
  if (!sale || sale.returned) throw new Error("not-refundable");
  let batches = s.batches;
  const moves: Movement[] = [];
  sale.lines.forEach((l) => { batches = applyPicks(batches, l.picks, 1); l.picks.forEach((p) => moves.push({ id: uid("mv"), at: new Date().toISOString(), productId: l.productId, batchId: p.batchId, qty: p.qty, type: "return", ref: sale.id })); });
  const cash = sale.pays.filter((p) => p.method === "cash").reduce((x, p) => x + p.amount, 0);
  const credit = sale.pays.filter((p) => p.method === "credit").reduce((x, p) => x + p.amount, 0);
  return {
    ...s, batches, moves: [...moves, ...s.moves],
    sales: s.sales.map((x) => (x.id === saleId ? { ...x, returned: true } : x)),
    customers: s.customers.map((c) => (c.id === sale.customerId ? { ...c, points: c.points + sale.pointsUsed - sale.pointsEarned, credit: Math.max(0, c.credit - credit) } : c)),
    register: { ...s.register, cashRefunds: s.register.cashRefunds + Math.min(cash, sale.total) },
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
    try { const raw = localStorage.getItem(KEY); if (raw) setState({ ...seed(), ...JSON.parse(raw) }); } catch { /* demo */ }
    setReady(true);
  }, []);
  useEffect(() => { if (ready) localStorage.setItem(KEY, JSON.stringify(state)); }, [state, ready]);
  const reset = useCallback(() => setState(seed()), []);
  return { state, setState, reset };
}
