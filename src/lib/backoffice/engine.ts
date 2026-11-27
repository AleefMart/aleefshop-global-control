// Grocery back office: pure rules for products, purchasing, warehouses, branches, investors and ledger.
export type Size = "small" | "growing" | "enterprise";
export const SIZE_LABEL: Record<Size, string> = { small: "Small shop (1 counter)", growing: "Growing store (warehouses + counters)", enterprise: "Supermarket chain (branches, investors, approvals)" };
export type Section = "products" | "suppliers" | "purchases" | "grn" | "payments" | "warehouses" | "branches" | "investors" | "ledger" | "accountants";
const SECTIONS: Record<Size, Section[]> = {
  small: ["products", "suppliers", "purchases", "grn", "payments", "ledger"],
  growing: ["products", "suppliers", "purchases", "grn", "payments", "warehouses", "branches", "ledger", "accountants"],
  enterprise: ["products", "suppliers", "purchases", "grn", "payments", "warehouses", "branches", "investors", "ledger", "accountants"],
};
export const sectionsFor = (s: Size) => SECTIONS[s];

export type BoProduct = { id: string; name: string; sku: string; barcode: string; category: string; brand: string; unit: string; cost: number; price: number; wholesale: number; vatPct: number; reorder: number; trackExpiry: boolean; supplierId: string };
export function validateProduct(p: BoProduct, all: BoProduct[]): string[] {
  const e: string[] = [];
  if (!p.name.trim()) e.push("Name is required");
  if (!p.sku.trim()) e.push("SKU is required");
  if (all.some((x) => x.id !== p.id && x.sku.trim().toLowerCase() === p.sku.trim().toLowerCase())) e.push("SKU already exists");
  if (p.barcode && all.some((x) => x.id !== p.id && x.barcode === p.barcode)) e.push("Barcode already exists");
  if (p.cost < 0 || p.price <= 0) e.push("Prices must be positive");
  if (p.price < p.cost) e.push("Selling price is below cost");
  if (p.wholesale && (p.wholesale < p.cost || p.wholesale > p.price)) e.push("Wholesale price must be between cost and selling price");
  if (p.vatPct < 0 || p.vatPct > 100) e.push("VAT must be 0–100%");
  return e;
}
export const margin = (p: Pick<BoProduct, "cost" | "price">) => (p.price > 0 ? Math.round(((p.price - p.cost) / p.price) * 1000) / 10 : 0);

export type PoLine = { productId: string; qty: number; cost: number; received: number; rejected: number };
export type PoStatus = "draft" | "pending_approval" | "approved" | "partial" | "received" | "cancelled";
export type Po = { id: string; supplierId: string; warehouseId: string; branchId: string; at: string; lines: PoLine[]; discount: number; vatPct: number; status: PoStatus; approvedBy?: string };
const r2 = (n: number) => Math.round(n * 100) / 100;
export function poTotals(po: Pick<Po, "lines" | "discount" | "vatPct">) {
  const sub = r2(po.lines.reduce((a, l) => a + l.qty * l.cost, 0));
  const disc = Math.min(po.discount, sub);
  const vat = r2(((sub - disc) * po.vatPct) / 100);
  return { sub, disc, vat, total: r2(sub - disc + vat) };
}
/** Enterprise POs above the limit must be approved by an accountant/owner before sending. */
export function submitStatus(size: Size, total: number, limit: number): PoStatus {
  return size === "enterprise" && total > limit ? "pending_approval" : "approved";
}
export function canApprove(role: Staff["role"], creatorRole: Staff["role"]) {
  return (role === "owner" || role === "accountant") && !(role === creatorRole && role !== "owner");
}

/** GRN: accepted + rejected may never exceed what is still open on the line. Value posts at PO cost, pro-rata for discount. */
export function receive(po: Po, qtys: Record<string, { ok: number; bad: number }>): { po: Po; value: number; accepted: { productId: string; qty: number; cost: number }[] } {
  if (po.status !== "approved" && po.status !== "partial") throw new Error("Only approved purchase orders can be received");
  const { sub, disc } = poTotals(po);
  const factor = sub > 0 ? (sub - disc) / sub : 1;
  const accepted: { productId: string; qty: number; cost: number }[] = [];
  const lines = po.lines.map((l) => {
    const q = qtys[l.productId] ?? { ok: 0, bad: 0 };
    if (q.ok < 0 || q.bad < 0) throw new Error("Quantities must be positive");
    if (q.ok + q.bad > l.qty - l.received - l.rejected) throw new Error("Received more than ordered");
    if (q.ok) accepted.push({ productId: l.productId, qty: q.ok, cost: r2(l.cost * factor) });
    return { ...l, received: l.received + q.ok, rejected: l.rejected + q.bad };
  });
  if (!accepted.length && !Object.values(qtys).some((q) => q.bad)) throw new Error("Enter a quantity to receive");
  const done = lines.every((l) => l.received + l.rejected >= l.qty);
  const value = r2(accepted.reduce((a, x) => a + x.qty * x.cost, 0) * (1 + po.vatPct / 100));
  return { po: { ...po, lines, status: done ? "received" : "partial" }, value, accepted };
}

export type Account = "cash" | "bank" | "inventory" | "payable" | "capital" | "vat_input" | "drawings" | "sales" | "expense";
export const ACCOUNTS: Record<Account, { name: string; type: "asset" | "liability" | "equity" | "income" | "expense" }> = {
  cash: { name: "Cash in hand", type: "asset" }, bank: { name: "Bank / mobile wallet", type: "asset" }, inventory: { name: "Inventory", type: "asset" }, vat_input: { name: "VAT input", type: "asset" },
  payable: { name: "Supplier payable", type: "liability" }, capital: { name: "Investor capital", type: "equity" }, drawings: { name: "Profit distributed", type: "equity" },
  sales: { name: "Sales", type: "income" }, expense: { name: "Operating expense", type: "expense" },
};
export type Journal = { id: string; at: string; memo: string; ref: string; branchId: string; party?: string; lines: { account: Account; dr: number; cr: number }[]; by: string };
export function postJournal(list: Journal[], j: Journal, lockDate: string): Journal[] {
  const dr = r2(j.lines.reduce((a, l) => a + l.dr, 0)), cr = r2(j.lines.reduce((a, l) => a + l.cr, 0));
  if (dr <= 0 || dr !== cr) throw new Error("Journal must balance (debit = credit)");
  if (lockDate && j.at.slice(0, 10) <= lockDate) throw new Error(`Books are locked up to ${lockDate}`);
  return [j, ...list];
}
export function balances(js: Journal[], branchId = "all") {
  const b = {} as Record<Account, number>;
  (Object.keys(ACCOUNTS) as Account[]).forEach((a) => (b[a] = 0));
  for (const j of js) if (branchId === "all" || j.branchId === branchId) for (const l of j.lines) b[l.account] = r2(b[l.account] + l.dr - l.cr);
  return b;
}
export function trialBalance(js: Journal[], branchId = "all") {
  const b = balances(js, branchId);
  const rows = (Object.keys(b) as Account[]).map((a) => ({ account: a, dr: b[a] > 0 ? b[a] : 0, cr: b[a] < 0 ? -b[a] : 0 }));
  return { rows, dr: r2(rows.reduce((a, r) => a + r.dr, 0)), cr: r2(rows.reduce((a, r) => a + r.cr, 0)) };
}
/** Supplier statement with running payable balance (credit increases what we owe). */
export function partyStatement(js: Journal[], party: string) {
  let bal = 0;
  return js.filter((j) => j.party === party).slice().reverse().map((j) => {
    const l = j.lines.find((x) => x.account === "payable");
    const cr = l?.cr ?? 0, dr = l?.dr ?? 0;
    bal = r2(bal + cr - dr);
    return { at: j.at, ref: j.ref, memo: j.memo, bill: cr, paid: dr, balance: bal };
  });
}
export const payable = (js: Journal[], party: string) => partyStatement(js, party).at(-1)?.balance ?? 0;
export function payJournal(id: string, at: string, supplierId: string, amount: number, via: "cash" | "bank", outstanding: number, branchId: string, by: string): Journal {
  if (amount <= 0) throw new Error("Enter a payment amount");
  if (amount > outstanding) throw new Error("Payment is more than the supplier is owed");
  return { id, at, memo: `Supplier payment (${via})`, ref: id, branchId, party: supplierId, by, lines: [{ account: "payable", dr: amount, cr: 0 }, { account: via, dr: 0, cr: amount }] };
}

export type Stock = Record<string, Record<string, number>>; // warehouseId -> productId -> qty
export const qtyAt = (s: Stock, w: string, p: string) => s[w]?.[p] ?? 0;
export function addStock(s: Stock, w: string, p: string, q: number): Stock {
  const next = qtyAt(s, w, p) + q;
  if (next < 0) throw new Error("Not enough stock in this warehouse");
  return { ...s, [w]: { ...(s[w] ?? {}), [p]: next } };
}
export function transfer(s: Stock, from: string, to: string, p: string, q: number): Stock {
  if (from === to) throw new Error("Choose two different warehouses");
  if (q <= 0) throw new Error("Enter a quantity");
  return addStock(addStock(s, from, p, -q), to, p, q);
}

export type Investor = { id: string; name: string; phone: string; sharePct: number; branchId: string };
export function validShares(list: Investor[]) { return list.reduce((a, i) => a + i.sharePct, 0) <= 100; }
/** Split a profit by share %; any unallocated % stays with the business. Rounding remainder goes to the largest holder. */
export function distribute(list: Investor[], profit: number) {
  if (profit <= 0) throw new Error("Only a positive profit can be distributed");
  if (!validShares(list)) throw new Error("Investor shares exceed 100%");
  const rows = list.map((i) => ({ id: i.id, amount: Math.floor((profit * i.sharePct) / 100 * 100) / 100 }));
  const target = r2((profit * list.reduce((a, i) => a + i.sharePct, 0)) / 100);
  const diff = r2(target - rows.reduce((a, r) => a + r.amount, 0));
  const top = list.slice().sort((a, b) => b.sharePct - a.sharePct)[0];
  return rows.map((r) => (top && r.id === top.id ? { ...r, amount: r2(r.amount + diff) } : r));
}

export type Branch = { id: string; name: string; kind: "main" | "branch" | "outlet"; city: string };
export type Counter = { id: string; name: string; branchId: string; cashierId: string; active: boolean };
export type Staff = { id: string; name: string; role: "owner" | "accountant" | "purchase" | "store_keeper" | "cashier"; branchId: string };
export function assignCashier(counters: Counter[], counterId: string, staff: Staff): Counter[] {
  if (staff.role !== "cashier" && staff.role !== "owner") throw new Error("Only a cashier can run a counter");
  const other = counters.find((c) => c.cashierId === staff.id && c.id !== counterId && c.active);
  if (other) throw new Error(`${staff.name} is already on ${other.name}`);
  return counters.map((c) => (c.id === counterId ? { ...c, cashierId: staff.id } : c));
}
export const BO_PERMS: Record<Staff["role"], Section[]> = {
  owner: ["products", "suppliers", "purchases", "grn", "payments", "warehouses", "branches", "investors", "ledger", "accountants"],
  accountant: ["suppliers", "purchases", "payments", "investors", "ledger"],
  purchase: ["products", "suppliers", "purchases", "grn"],
  store_keeper: ["products", "grn", "warehouses"],
  cashier: ["branches"],
};
