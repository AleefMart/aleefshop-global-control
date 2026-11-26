import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { Kpi, PageHeader, SectionTitle, StatusPill } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatMoney } from "@/lib/admin/currency";
import { isModuleOn, useAdmin } from "@/lib/admin/store";
import {
  canCancel, FULFILMENT, FULFILMENT_LABEL, isDelivery, type Fulfilment, canCashOut, canDeleteRegister, canVoid, cartTotals, expectedCash, tierPrice, deliveryCharge, DISCOUNT_CAP, nextDelivery, returnableQty, sessionSummary, discountAllowed, expired, lowStock, nearExpiry, nextStatus, PERMISSIONS, slotAvailable, stockOf, stockValuation,
  type CartLine, type Payment, type Product, type StaffRole,
} from "@/lib/grocery/engine";
import { BUNDLE, MANUAL, reconcileManual, syncSale, cashMove, catalog, checkout, closeSession, openSession, sellable, voidSale, processReturn, receivePO, refund, today, uid, useGrocery, type GroceryState } from "@/lib/grocery/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/grocery")({
  head: () => ({
    meta: [
      { title: "Dual POS & Grocery ERP — AleefShop Orbit" },
      { name: "description", content: "Supermarket POS, FEFO inventory, purchases, loyalty, promotions, online orders and reports." },
      { property: "og:title", content: "Dual POS & Grocery ERP — AleefShop Orbit" },
      { property: "og:description", content: "Supermarket POS, FEFO inventory, purchases, loyalty, promotions, online orders and reports." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: GroceryPanel,
});

const CUR = "BDT";
const m = (n: number) => formatMoney(n, CUR);
const TABS = [
  ["dashboard", "Dashboard", "reports"], ["pos", "POS & register", "pos"], ["returns", "Returns & exchange", "pos"], ["registers", "Registers & sessions", "pos"], ["products", "Products", "inventory"], ["inventory", "Inventory", "inventory"],
  ["purchases", "Purchases & suppliers", "purchases"], ["customers", "Customers & loyalty", "customers"], ["promotions", "Promotions", "promotions"],
  ["orders", "Online orders", "orders"], ["reports", "Reports", "reports"],
] as const;
type Tab = (typeof TABS)[number][0];
type Api = ReturnType<typeof useGrocery>;
const sel = "h-9 rounded-md border bg-background px-2 text-sm";
const err = (e: unknown) => toast.error(e instanceof Error ? e.message : String(e));

function GroceryPanel() {
  const api = useGrocery();
  const { state: s, setState } = api;
  const perms = PERMISSIONS[s.role];
  const visible = TABS.filter((t) => perms.includes(t[2]));
  const [tab, setTab] = useState<Tab>("dashboard");
  const cur = visible.some((t) => t[0] === tab) ? tab : (visible[0]?.[0] ?? "pos");
  const admin = useAdmin();
  const countryOn = isModuleOn(admin.matrix, "BD", "grocery");

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Store panel · Grocery ERP (Super Markets)"
        title={<>Sylhet Fresh Mart <span className="text-gradient-saffron">store panel</span></>}
        desc="Everything here is unlocked by Master Admin → country module → plan → store toggle. Demo data is saved in this browser."
        actions={
          <>
            <select aria-label="Staff role" className={sel} value={s.role} onChange={(e) => setState({ ...s, role: e.target.value as StaffRole })}>
              {(Object.keys(PERMISSIONS) as StaffRole[]).map((r) => <option key={r} value={r}>{r.replace("_", " ")}</option>)}
            </select>
            <Button variant="soft" onClick={() => { api.reset(); toast.success("Demo data reset"); }}>Reset demo</Button>
          </>
        }
      />
      <div className="flex flex-wrap gap-1.5" role="tablist">
        {visible.map(([id, label]) => (
          <button key={id} role="tab" aria-selected={cur === id} onClick={() => setTab(id)}
            className={cn("rounded-full border px-3 py-1.5 text-sm", cur === id ? "border-primary bg-primary text-primary-foreground" : "bg-surface hover:bg-surface-2")}>{label}</button>
        ))}
        <span className={cn("chip ms-auto", countryOn ? "text-success" : "text-destructive")}>🇧🇩 Grocery ERP {countryOn ? "enabled by Master Admin" : "disabled by Master Admin"}</span>
      </div>
      {!countryOn && <div className="panel p-6 text-sm">Master Admin has switched Grocery ERP off for Bangladesh, so this store panel is locked.</div>}
      {countryOn && <>
      {cur === "dashboard" && <Dashboard s={s} />}
      {cur === "pos" && <Pos api={api} />}
      {cur === "returns" && <Returns api={api} />}
      {cur === "registers" && <Registers api={api} />}
      {cur === "products" && <Products api={api} />}
      {cur === "inventory" && <Inventory api={api} />}
      {cur === "purchases" && <Purchases api={api} />}
      {cur === "customers" && <Customers api={api} />}
      {cur === "promotions" && <Promotions api={api} />}
      {cur === "orders" && <Orders api={api} />}
      {cur === "reports" && <Reports api={api} />}
      </>}
    </div>
  );
}

function Dashboard({ s }: { s: GroceryState }) {
  const t = today();
  const sales = s.sales.filter((x) => !x.returned && !x.voided);
  const todays = sales.filter((x) => x.at.slice(0, 10) === t);
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi label="Today's sales" value={m(todays.reduce((a, x) => a + x.total, 0))} hint={`${todays.length} invoices`} />
        <Kpi label="Stock value (FEFO cost)" value={m(stockValuation(s.batches, t))} />
        <Kpi label="Low stock items" value={lowStock(s.products, s.batches, t).length} />
        <Kpi label="Expired batches" value={expired(s.batches, t).length} hint={`${nearExpiry(s.batches, t, s.nearDays).length} expiring in ${s.nearDays} days`} />
      </div>
      <div className="panel p-4">
        <SectionTitle>Alerts</SectionTitle>
        <ul className="mt-2 space-y-1 text-sm">
          {lowStock(s.products, s.batches, t).map((p) => <li key={p.id}>⚠ {p.name}: {stockOf(s.batches, p.id, t)} {p.unit} left (reorder at {p.reorder})</li>)}
          {expired(s.batches, t).map((b) => <li key={b.id} className="text-destructive">✕ Batch {b.id} expired {b.expiry} — write off in Inventory</li>)}
        </ul>
      </div>
    </div>
  );
}

function Pos({ api }: { api: Api }) {
  const { state: s, setState } = api;
  const t = today();
  const [cart, setCart] = useState<CartLine[]>([]);
  const [holdNote, setHoldNote] = useState("");
  const [creditSale, setCreditSale] = useState(false);
  const [note, setNote] = useState("");
  const [closeNote, setCloseNote] = useState("");
  const [ct, setCt] = useState({ type: "in" as "in" | "out", amount: 0, reason: "" });
  const [editing, setEditing] = useState<string | null>(null);
  const cat = useMemo(() => catalog(s), [s]);
  const [code, setCode] = useState("");
  const [cartDiscount, setCartDiscount] = useState(0);
  const [customerId, setCustomerId] = useState("");
  const [points, setPoints] = useState(0);
  const [pays, setPays] = useState<Payment[]>([{ method: "cash", amount: 0 }]);
  const [opening, setOpening] = useState(1000);
  const [counted, setCounted] = useState(0);
  const [receipt, setReceipt] = useState<string | null>(null);
  const [regId, setRegId] = useState(s.registers.find((r) => r.status === "active")?.id ?? "");
  const [ful, setFul] = useState<Fulfilment>("takeaway");
  const home = isDelivery(ful);
  const [mode, setMode] = useState<"catalog" | "manual">("catalog");
  const [mf, setMf] = useState({ name: "", qty: 1, price: 0, vatPct: 0, category: "Manual", sku: "", affectsStock: false, linkedProductId: "" });
  const [flt, setFlt] = useState({ category: "", sub: "", brand: "", company: "", supplier: "" });
  const [rider, setRider] = useState("");
  const [qr, setQr] = useState("");
  const [mp, setMp] = useState({ points: 0, reason: "" });
  const [dl, setDl] = useState({ name: "", phone: "", address: "", area: "", distanceKm: 2 });
  const [qc, setQc] = useState({ name: "", phone: "" });
  const totals = useMemo(() => { try { return cartTotals(cart, cat, s.promos, t, cartDiscount); } catch { return null; } }, [cart, cat, s.promos, t, cartDiscount]);
  const customer = s.customers.find((c) => c.id === customerId);
  let shipping = 0; let shipErr = "";
  if (home) { try { shipping = deliveryCharge(dl.distanceKm, s.deliveryTiers); } catch { shipErr = "Outside delivery coverage"; } }
  const due = totals ? Math.max(0, totals.total - points / 100) + shipping : 0;
  const drawer = expectedCash(s.register.opening, s.register.cashSales, s.register.cashRefunds, s.register.cashIn ?? 0, s.register.cashOut ?? 0);
  const regName = s.registers.find((r) => r.id === s.register.registerId)?.name ?? "Register";

  const add = (p: Product, qty = 1) => {
    const have = cart.find((l) => l.productId === p.id)?.qty ?? 0;
    if (have + qty > sellable(s, p.id, t)) return void toast.error(`Only ${sellable(s, p.id, t)} ${p.unit} sellable (expired stock is blocked)`);
    setCart((c) => (c.some((l) => l.productId === p.id) ? c.map((l) => (l.productId === p.id ? { ...l, qty: +(l.qty + qty).toFixed(3) } : l)) : [...c, { productId: p.id, qty, discount: 0 }]));
  };
  const scan = () => {
    const [c, w] = code.trim().split("*");
    const pack = s.products.map((x) => ({ x, pk: x.packs?.find((k) => k.barcode === c) })).find((y) => y.pk);
    if (pack?.pk) { add(pack.x, pack.pk.factor * (w ? Number(w) : 1)); setCode(""); return void toast.info(`${pack.pk.name} = ${pack.pk.factor} ${pack.x.unit}`); }
    const p = cat.find((x) => x.active && (x.barcode === c || x.sku.toLowerCase() === c?.toLowerCase() || x.name.toLowerCase().includes((c ?? "").toLowerCase())));
    if (!p || !c) return void toast.error("No product for that barcode / SKU");
    add(p, p.weighable && w ? Number(w) : 1); setCode("");
  };
  const pay = () => {
    if (!totals) return;
    if (!discountAllowed(s.role, totals.subtotal, cartDiscount + cart.reduce((a, l) => a + l.discount, 0))) return void toast.error(`${s.role} may discount at most ${DISCOUNT_CAP[s.role]}%`);
    try {
      const base = editing ? voidSale(s, editing) : s;
      const r = checkout(base, cart, { cartDiscount, pays, customerId: customerId || undefined, pointsRequested: points, delivery: home ? { ...dl, ...(rider ? { rider } : {}) } : undefined, fulfilment: ful, manualPoints: mp.points, manualReason: mp.reason, creditSale, note, ...(editing ? { editedFrom: editing } : {}) });
      setState(r.state); setEditing(null); setNote(""); setCreditSale(false);
      if (s.autoPrint) setTimeout(() => printReceipt(r.state, r.sale.id), 50); setCart([]); setPoints(0); setCartDiscount(0); setPays([{ method: "cash", amount: 0 }]);
      setFul("takeaway"); setMp({ points: 0, reason: "" }); setReceipt(`${r.sale.id}${r.sale.shipping ? ` · delivery ${m(r.sale.shipping)}` : ""} · paid ${m(r.sale.total)} · change ${m(r.change)}${r.sale.pointsEarned ? ` · +${r.sale.pointsEarned} pts` : ""}`);
      toast.success("Sale completed");
    } catch (e) { err(e); }
  };

  if (!s.register.open)
    return (
      <div className="panel max-w-md space-y-3 p-5">
        <SectionTitle>Open cash register</SectionTitle>
        <select aria-label="Register" className={cn(sel, "w-full")} value={regId} onChange={(e) => setRegId(e.target.value)}>
          {s.registers.filter((r) => r.status === "active").map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
        </select>
        <label className="block text-sm">Opening float (BDT)<Input type="number" value={opening} onChange={(e) => setOpening(+e.target.value)} /></label>
        <Button variant="hero" onClick={() => { try { setState(openSession(s, regId, opening)); } catch (e) { err(e); } }}>Open register</Button>
        {s.register.history.map((h) => <div key={h.at} className="text-xs text-muted-foreground">{h.at.slice(0, 16)} · expected {m(h.expected)} · counted {m(h.counted)} · variance {m(h.variance)}</div>)}
      </div>
    );

  return (
    <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
      <div className="panel space-y-3 p-4">
        <div className="flex gap-2">
          <Input aria-label="Barcode or SKU" placeholder="Scan barcode / SKU / name (weighable: code*1.25)" value={code} onChange={(e) => setCode(e.target.value)} onKeyDown={(e) => e.key === "Enter" && scan()} />
          <Button onClick={scan}>Add</Button>
        </div>
        <div className="flex flex-wrap items-center gap-1">
          <Button size="sm" variant={mode === "catalog" ? "hero" : "outline"} onClick={() => setMode("catalog")}>Catalog / Stock POS</Button>
          <Button size="sm" variant={mode === "manual" ? "hero" : "outline"} onClick={() => setMode("manual")}>Manual POS / Voucher</Button>
          <label className="ms-auto flex items-center gap-1 text-xs"><input type="checkbox" checked={s.offline} onChange={(e) => setState({ ...s, offline: e.target.checked })} /> Offline queue (demo)</label>
        </div>
        {mode === "manual" ? <div className="grid gap-2 rounded-md border p-3 text-sm sm:grid-cols-3">
          <Input aria-label="Manual description" placeholder="Product / service description" className="sm:col-span-3" value={mf.name} onChange={(e) => setMf({ ...mf, name: e.target.value })} />
          <label className="text-xs">Qty<Input aria-label="Manual qty" type="number" value={mf.qty} onChange={(e) => setMf({ ...mf, qty: +e.target.value })} /></label>
          <label className="text-xs">Unit price<Input aria-label="Manual price" type="number" value={mf.price} onChange={(e) => setMf({ ...mf, price: +e.target.value })} /></label>
          <label className="text-xs">VAT %<Input aria-label="Manual VAT" type="number" value={mf.vatPct} onChange={(e) => setMf({ ...mf, vatPct: +e.target.value })} /></label>
          <Input aria-label="Manual category" placeholder="Category" value={mf.category} onChange={(e) => setMf({ ...mf, category: e.target.value })} />
          <Input aria-label="Manual SKU" placeholder="Item/SKU (optional)" value={mf.sku} onChange={(e) => setMf({ ...mf, sku: e.target.value })} />
          <select aria-label="Stock behaviour" className={sel} value={mf.affectsStock ? "yes" : "no"} onChange={(e) => setMf({ ...mf, affectsStock: e.target.value === "yes" })}><option value="no">Do not affect stock</option><option value="yes">Affect linked stock</option></select>
          {mf.affectsStock && <select aria-label="Linked product" className={cn(sel, "sm:col-span-3")} value={mf.linkedProductId} onChange={(e) => setMf({ ...mf, linkedProductId: e.target.value })}><option value="">Link to product…</option>{s.products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>}
          <Button className="sm:col-span-3" onClick={() => {
            if (!mf.name.trim() || mf.qty <= 0 || mf.price < 0) return void toast.error("Description, qty > 0 and price required");
            if (mf.affectsStock && !mf.linkedProductId) return void toast.error("Choose the linked product");
            const id = uid("mi");
            setState({ ...s, manualItems: [...s.manualItems, { id, name: mf.name.trim(), price: mf.price, vatPct: mf.vatPct, category: mf.category, sku: mf.sku, affectsStock: mf.affectsStock, linkedProductId: mf.linkedProductId || undefined }] });
            setCart((c) => [...c, { productId: MANUAL + id, qty: mf.qty, discount: 0 }]); setMf({ ...mf, name: "", price: 0, sku: "" });
          }}>+ Add manual line</Button>
          <div className="text-xs text-muted-foreground sm:col-span-3">A no-stock manual sale stays in sales history; "Adjust to inventory" later makes a separate stock adjustment and never rewrites the invoice.</div>
        </div> : <>
        <div className="flex flex-wrap gap-1">
          {(["category", "sub", "brand", "company", "supplier"] as const).map((k) => (
            <select key={k} aria-label={`Filter ${k}`} className={sel} value={flt[k]} onChange={(e) => setFlt({ ...flt, [k]: e.target.value })}>
              <option value="">All {k === "sub" ? "sub-categories" : k}</option>{[...new Set(cat.map((p) => (p as Record<string, unknown>)[k] as string | undefined).filter(Boolean))].map((v) => <option key={v}>{v}</option>)}
            </select>))}
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {cat.filter((p) => p.active && !p.id.startsWith(MANUAL) && (Object.keys(flt) as (keyof typeof flt)[]).every((k) => !flt[k] || (p as Record<string, unknown>)[k] === flt[k])).map((p) => (
            <button key={p.id} onClick={() => add(p, p.weighable ? 0.5 : 1)} className="rounded-md border bg-surface p-2 text-left text-xs hover:border-primary">
              <div className="font-medium">{p.name}</div><div className="text-muted-foreground">{m(p.price)}/{p.unit} · {sellable(s, p.id, t)}</div>
              {p.tiers?.length ? <div className="text-success">{p.tiers.map((x) => `${x.minQty}+ @ ${x.price}`).join(" · ")}</div> : null}
            </button>
          ))}
        </div></>}
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-muted-foreground"><tr><th>Item</th><th>Qty</th><th>Promo</th><th className="text-right">Net</th><th /></tr></thead>
          <tbody>
            {totals?.lines.map((l) => (
              <tr key={l.productId} className="border-t">
                <td className="py-1">{l.name}</td>
                <td><Input aria-label={`Qty ${l.name}`} className="h-7 w-20" type="number" step="0.25" value={l.qty} onChange={(e) => setCart((c) => c.map((x) => (x.productId === l.productId ? { ...x, qty: Math.max(0.01, +e.target.value) } : x)))} /></td>
                <td className="text-xs text-success">{l.promo}</td>
                <td className="text-right font-mono">{m(l.net)}</td>
                <td><button className="px-2 text-destructive" onClick={() => setCart((c) => c.filter((x) => x.productId !== l.productId))}>✕</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="flex flex-wrap gap-2">
          <Input aria-label="Hold note" className="w-40" placeholder="Hold note" value={holdNote} onChange={(e) => setHoldNote(e.target.value)} />
          {([["hold", "HLD", "Hold bill"], ["draft", "DRF", "Save draft"], ["quotation", "QTN", "Quotation"]] as const).map(([ty, pre, label]) => (
            <Button key={ty} variant="soft" disabled={!cart.length} onClick={() => { setState({ ...s, holds: [{ id: uid(pre), type: ty, total: totals?.total ?? 0, at: new Date().toISOString(), note: holdNote, customerId: customerId || undefined, cart }, ...s.holds] }); setCart([]); setHoldNote(""); toast.success(`${label} saved`); }}>{label}</Button>))}
        </div>
        {s.holds.length > 0 && <div className="space-y-1 text-xs">{s.holds.map((h) => (
          <div key={h.id} className="flex flex-wrap items-center gap-2 rounded border px-2 py-1"><span className="font-mono">{h.id}</span><span className="chip">{h.type ?? "hold"}</span><span>{h.note || "—"}</span>{h.total ? <span>{m(h.total)}</span> : null}<span>{h.cart.length} items</span>
            <Button size="sm" variant="outline" className="ms-auto" onClick={() => { setCart(h.cart); setCustomerId(h.customerId ?? ""); setState({ ...s, holds: s.holds.filter((x) => x.id !== h.id) }); }}>Resume</Button>
            <button className="text-destructive" aria-label={`Delete ${h.id}`} onClick={() => setState({ ...s, holds: s.holds.filter((x) => x.id !== h.id) })}>✕</button></div>))}</div>}
        {editing && <div className="rounded border border-warning/50 p-2 text-xs">Editing {editing}: completing will void the original and issue a new invoice. <button className="underline" onClick={() => { setEditing(null); setCart([]); }}>Cancel edit</button></div>}
        <div className="text-sm"><SectionTitle>This session's sales</SectionTitle>
          {s.sales.filter((x) => x.sessionId === s.register.sessionId && !x.exchangeOf).map((x) => (
            <div key={x.id} className="flex flex-wrap items-center gap-2 border-t py-1 text-xs"><span className="font-mono">{x.id}</span><span>{m(x.total)}</span><span>{x.pays.map((p) => p.method).join("+")}</span>{x.voided && <span className="chip text-destructive">void</span>}{x.editedFrom && <span className="chip">edit of {x.editedFrom}</span>}
              <span className="ms-auto flex gap-1">
                <Button size="sm" variant="outline" onClick={() => printReceipt(s, x.id)}>Print</Button>
                <Button size="sm" variant="outline" disabled={!canVoid(x, s.register.sessionId)} onClick={() => { setEditing(x.id); setCart(x.lines.map((l) => ({ productId: l.productId, qty: l.qty, discount: 0 }))); setCustomerId(x.customerId ?? ""); }}>Edit</Button>
                <Button size="sm" variant="outline" disabled={!canVoid(x, s.register.sessionId)} onClick={() => { try { setState(voidSale(s, x.id)); toast.success("Sale voided; stock and points restored"); } catch (e) { err(e); } }}>Void</Button>
              </span></div>))}
        </div>
      </div>
      <div className="panel space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground"><span>🖥 {regName} · session {s.register.sessionId}</span>
          <select aria-label="Fulfilment mode" className={sel} value={ful} onChange={(e) => setFul(e.target.value as Fulfilment)}>{FULFILMENT.map((f) => <option key={f} value={f}>{FULFILMENT_LABEL[f]}</option>)}</select></div>
        <select aria-label="Customer" className={cn(sel, "w-full")} value={customerId} onChange={(e) => { setCustomerId(e.target.value); setPoints(0); }}>
          <option value="">Walk-in customer</option>
          {s.customers.map((c) => <option key={c.id} value={c.id}>{c.name} · {c.points} pts · due {m(c.credit)}{c.wallet ? ` · wallet ${m(c.wallet)}` : ""}</option>)}
        </select>
        <div className="flex gap-1">
          <Input aria-label="Quick customer name" placeholder="New customer name" value={qc.name} onChange={(e) => setQc({ ...qc, name: e.target.value })} />
          <Input aria-label="Quick customer phone" placeholder="Phone" value={qc.phone} onChange={(e) => setQc({ ...qc, phone: e.target.value })} />
          <Button size="sm" variant="soft" onClick={() => {
            if (!qc.name || !qc.phone) return void toast.error("Name and phone required");
            if (s.customers.some((c) => c.phone === qc.phone)) return void toast.error("Phone already registered");
            const id = uid("c"); setState({ ...s, customers: [...s.customers, { id, name: qc.name, phone: qc.phone, points: 0, credit: 0, creditLimit: 2000, wallet: 0 }] }); setCustomerId(id); setQc({ name: "", phone: "" });
          }}>+ Add</Button>
        </div>
        {customer && <div className="flex flex-wrap items-center gap-2 text-xs"><span>Wallet {m(customer.wallet ?? 0)} · {customer.points} pts · #{customer.id}</span>
          <Button size="sm" variant="outline" disabled={!(customer.wallet ?? 0)} onClick={() => setPays([{ method: "wallet", amount: Math.min(customer.wallet ?? 0, due) }, { method: "cash", amount: Math.max(0, Math.ceil(due - Math.min(customer.wallet ?? 0, due))) }])}>Auto wallet redeem</Button></div>}
        <div className="flex gap-1"><Input aria-label="Scan user QR" placeholder="Scan user QR / phone" value={qr} onChange={(e) => setQr(e.target.value)} />
          <Button size="sm" variant="outline" onClick={() => { const c = s.customers.find((x) => x.phone === qr.trim() || x.id === qr.trim()); if (!c) return void toast.error("No customer for that QR"); setCustomerId(c.id); setQr(""); toast.success(`QR resolved: ${c.name}`); }}>Resolve QR</Button></div>
        {home && <div className="grid grid-cols-2 gap-2 rounded-md border p-2 text-sm">
          <select aria-label="Delivery man" className={cn(sel, "col-span-2")} value={rider} onChange={(e) => setRider(e.target.value)}><option value="">Assign delivery man later</option>{s.riders.map((r) => <option key={r.id} value={r.name}>{r.name} · {r.type}</option>)}</select>
          {customer && <Button size="sm" variant="outline" className="col-span-2" onClick={() => setDl({ ...dl, name: customer.name, phone: customer.phone })}>Use customer details</Button>}
          <Input aria-label="Delivery name" placeholder="Receiver name" value={dl.name} onChange={(e) => setDl({ ...dl, name: e.target.value })} />
          <Input aria-label="Delivery phone" placeholder="Phone" value={dl.phone} onChange={(e) => setDl({ ...dl, phone: e.target.value })} />
          <Input aria-label="Delivery address" placeholder="Address" className="col-span-2" value={dl.address} onChange={(e) => setDl({ ...dl, address: e.target.value })} />
          <Input aria-label="Delivery area" placeholder="Area" value={dl.area} onChange={(e) => setDl({ ...dl, area: e.target.value })} />
          <label className="text-xs">Distance (km)<Input aria-label="Distance km" type="number" step="0.5" value={dl.distanceKm} onChange={(e) => setDl({ ...dl, distanceKm: +e.target.value })} /></label>
          <div className={cn("col-span-2 text-xs", shipErr ? "text-destructive" : "text-muted-foreground")}>{shipErr || `Delivery charge ${m(shipping)} (${s.deliveryTiers.map((x) => `${x.from}–${x.to} km ${m(x.charge)}`).join(" · ")})`}</div>
        </div>}
        <div className="grid grid-cols-2 gap-2 text-sm">
          <label>Cart discount<Input type="number" value={cartDiscount} onChange={(e) => setCartDiscount(+e.target.value)} /></label>
          <label>Redeem points{customer && <span className="text-xs text-muted-foreground"> (max {customer.points})</span>}<Input type="number" step="100" disabled={!customer} value={points} onChange={(e) => setPoints(+e.target.value)} /></label>
        </div>
        <dl className="space-y-1 font-mono text-sm">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{m(totals?.subtotal ?? 0)}</dd></div>
          <div className="flex justify-between"><dt>Discounts</dt><dd>−{m(totals?.discount ?? 0)}</dd></div>
          <div className="flex justify-between"><dt>VAT</dt><dd>{m(totals?.vat ?? 0)}</dd></div>
          <div className="flex justify-between"><dt>Points ({points} = {m(points / 100)})</dt><dd>−{m(points / 100)}</dd></div>
          {home && <div className="flex justify-between"><dt>Delivery charge</dt><dd>{m(shipping)}</dd></div>}
          <div className="flex justify-between border-t pt-1 text-lg font-bold"><dt>Due</dt><dd>{m(due)}</dd></div>
        </dl>
        {pays.map((p, i) => (
          <div key={i} className="flex gap-2">
            <select aria-label="Payment method" className={sel} value={p.method} onChange={(e) => setPays((x) => x.map((y, j) => (j === i ? { ...y, method: e.target.value as Payment["method"] } : y)))}>
              <option value="cash">Cash</option><option value="card">Card</option><option value="bank">Bank</option><option value="bkash">Mobile wallet (bKash)</option><option value="wallet">Customer wallet</option><option value="qr">QR Pay</option><option value="cod">COD (delivery)</option><option value="credit">Due / Credit</option>
            </select>
            <Input aria-label="Payment amount" type="number" value={p.amount} onChange={(e) => setPays((x) => x.map((y, j) => (j === i ? { ...y, amount: +e.target.value } : y)))} />
          </div>
        ))}
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setPays((x) => [...x, { method: "card", amount: 0 }])}>Split payment</Button>
          <Button variant="outline" size="sm" onClick={() => setPays([{ method: "cash", amount: Math.ceil(due) }])}>Exact cash</Button>
        </div>
        {customer && s.manualLoyalty.enabled && (s.role === "owner" || s.role === "manager") && <div className="flex gap-1 text-xs">
          <Input aria-label="Manual loyalty points" type="number" className="w-28" placeholder="Bonus pts" value={mp.points} onChange={(e) => setMp({ ...mp, points: +e.target.value })} />
          <Input aria-label="Manual loyalty reason" placeholder={`Reason (daily cap ${s.manualLoyalty.cap} pts)`} value={mp.reason} onChange={(e) => setMp({ ...mp, reason: e.target.value })} /></div>}
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={creditSale} onChange={(e) => setCreditSale(e.target.checked)} /> Credit sale — unpaid amount goes to customer due</label>
        <Input aria-label="Sale note" placeholder="Invoice note" value={note} onChange={(e) => setNote(e.target.value)} />
        <label className="flex items-center gap-2 text-xs text-muted-foreground"><input type="checkbox" checked={s.autoPrint} onChange={(e) => setState({ ...s, autoPrint: e.target.checked })} /> Auto-print 80mm receipt</label>
        <Button variant="hero" className="w-full" disabled={!cart.length || !!shipErr} onClick={pay}>Complete sale</Button>
        {receipt && <div className="flex items-center justify-between rounded-md border border-success/40 p-2 text-sm text-success">Receipt {receipt}<Button size="sm" variant="outline" onClick={() => printReceipt(s, receipt.split(" ")[0] ?? "")}>Print</Button></div>}
        <div className="border-t pt-3 text-sm">
          <SectionTitle>Close register</SectionTitle>
          <div className="text-xs text-muted-foreground">Opening {m(s.register.opening)} · cash sales {m(s.register.cashSales)} · refunds {m(s.register.cashRefunds)} · in {m(s.register.cashIn ?? 0)} · out {m(s.register.cashOut ?? 0)} · <b>expected {m(drawer)}</b></div>
          <div className="mt-2 flex flex-wrap gap-1">
            <select aria-label="Cash move type" className={sel} value={ct.type} onChange={(e) => setCt({ ...ct, type: e.target.value as "in" | "out" })}><option value="in">Cash in</option><option value="out">Cash out</option></select>
            <Input aria-label="Cash move amount" type="number" className="w-24" value={ct.amount} onChange={(e) => setCt({ ...ct, amount: +e.target.value })} />
            <Input aria-label="Cash move reason" className="w-36" placeholder="Reason" value={ct.reason} onChange={(e) => setCt({ ...ct, reason: e.target.value })} />
            <Button size="sm" variant="soft" disabled={ct.type === "out" && !canCashOut(drawer, ct.amount)} onClick={() => { try { setState(cashMove(s, ct.type, ct.amount, ct.reason, drawer)); setCt({ ...ct, amount: 0, reason: "" }); } catch (e) { err(e); } }}>Save</Button>
          </div>
          <Input aria-label="Closing note" className="mt-2" placeholder="Closing note" value={closeNote} onChange={(e) => setCloseNote(e.target.value)} />
          <div className="mt-2 flex gap-2">
            <Input aria-label="Counted cash" type="number" value={counted} onChange={(e) => setCounted(+e.target.value)} />
            <Button variant="soft" onClick={() => {
              const v = { expected: drawer, variance: Math.round((counted - drawer) * 100) / 100 };
              setState(closeSession(s, counted, v.expected, v.variance, closeNote)); setCloseNote("");
              toast.info(`Z-report: expected ${m(v.expected)}, variance ${m(v.variance)}`);
            }}>Close (Z-report)</Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function PricingAndBundles({ api }: { api: Api }) {
  const { state: s, setState } = api;
  const [pid, setPid] = useState(s.products[0]?.id ?? "");
  const [tier, setTier] = useState({ minQty: 10, price: 0 });
  const [pack, setPack] = useState({ name: "Carton", factor: 12, barcode: "" });
  const [b, setB] = useState({ name: "", price: 0, barcode: "" });
  const [parts, setParts] = useState<{ productId: string; qty: number }[]>([]);
  const p = s.products.find((x) => x.id === pid);
  const upd = (patch: Partial<Product>) => setState({ ...s, products: s.products.map((x) => (x.id === pid ? { ...x, ...patch } : x)) });
  const allBarcodes = [...s.products.map((x) => x.barcode), ...s.products.flatMap((x) => x.packs?.map((k) => k.barcode) ?? []), ...s.bundles.map((x) => x.barcode)];
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="panel space-y-2 p-4 text-sm">
        <SectionTitle>Wholesale price tiers & pack units</SectionTitle>
        <select aria-label="Tier product" className={cn(sel, "w-full")} value={pid} onChange={(e) => setPid(e.target.value)}>{s.products.map((x) => <option key={x.id} value={x.id}>{x.name} · {m(x.price)}</option>)}</select>
        <div className="flex gap-1"><Input aria-label="Tier min qty" type="number" value={tier.minQty} onChange={(e) => setTier({ ...tier, minQty: +e.target.value })} /><Input aria-label="Tier price" type="number" value={tier.price} onChange={(e) => setTier({ ...tier, price: +e.target.value })} />
          <Button size="sm" onClick={() => { if (!p || tier.minQty <= 1 || tier.price <= 0) return void toast.error("Min qty > 1 and price > 0"); if (tier.price >= p.price) return void toast.error("Tier price must be below normal price"); if (tier.price < p.cost) toast.warning("Tier price below cost"); upd({ tiers: [...(p.tiers ?? []).filter((x) => x.minQty !== tier.minQty), tier].sort((a, c) => a.minQty - c.minQty) }); }}>Add tier</Button></div>
        {p?.tiers?.map((x) => <div key={x.minQty} className="flex justify-between border-t py-0.5">{x.minQty}+ {p.unit} → {m(x.price)} (e.g. {x.minQty} = {m(tierPrice(p.price, p.tiers, x.minQty) * x.minQty)})<button className="text-destructive" onClick={() => upd({ tiers: (p.tiers ?? []).filter((y) => y.minQty !== x.minQty) })}>✕</button></div>)}
        <div className="flex gap-1 pt-2"><Input aria-label="Pack name" value={pack.name} onChange={(e) => setPack({ ...pack, name: e.target.value })} /><Input aria-label="Pack factor" type="number" className="w-20" value={pack.factor} onChange={(e) => setPack({ ...pack, factor: +e.target.value })} /><Input aria-label="Pack barcode" placeholder="Pack barcode" value={pack.barcode} onChange={(e) => setPack({ ...pack, barcode: e.target.value })} />
          <Button size="sm" onClick={() => { if (!p || pack.factor < 2 || !pack.barcode) return void toast.error("Factor ≥ 2 and barcode required"); if (allBarcodes.includes(pack.barcode)) return void toast.error("Barcode already used"); upd({ packs: [...(p.packs ?? []), pack] }); setPack({ ...pack, barcode: "" }); }}>Add pack</Button></div>
        {p?.packs?.map((k) => <div key={k.barcode} className="flex justify-between border-t py-0.5">{k.name} = {k.factor} {p.unit} · {k.barcode}<button className="text-destructive" onClick={() => upd({ packs: (p.packs ?? []).filter((y) => y.barcode !== k.barcode) })}>✕</button></div>)}
      </div>
      <div className="panel space-y-2 p-4 text-sm">
        <SectionTitle>Product bundles / combo packs</SectionTitle>
        <div className="flex gap-1"><Input aria-label="Bundle name" placeholder="Bundle name" value={b.name} onChange={(e) => setB({ ...b, name: e.target.value })} /><Input aria-label="Bundle price" type="number" className="w-24" value={b.price} onChange={(e) => setB({ ...b, price: +e.target.value })} /><Input aria-label="Bundle barcode" placeholder="Barcode" value={b.barcode} onChange={(e) => setB({ ...b, barcode: e.target.value })} /></div>
        <div className="flex gap-1"><Button size="sm" variant="outline" onClick={() => setParts((x) => x.some((y) => y.productId === pid) ? x.map((y) => y.productId === pid ? { ...y, qty: y.qty + 1 } : y) : [...x, { productId: pid, qty: 1 }])}>+ Add selected product as component</Button></div>
        {parts.map((x) => <div key={x.productId} className="text-xs">{s.products.find((y) => y.id === x.productId)?.name} ×{x.qty}</div>)}
        <Button size="sm" variant="hero" onClick={() => {
          if (!b.name || !b.barcode || b.price <= 0 || parts.length < 2) return void toast.error("Name, barcode, price and at least 2 components");
          if (allBarcodes.includes(b.barcode)) return void toast.error("Barcode already used");
          const id = uid("bd"); setState({ ...s, bundles: [...s.bundles, { id, code: id.toUpperCase(), barcode: b.barcode, name: b.name, price: b.price, items: parts, active: true }] }); setB({ name: "", price: 0, barcode: "" }); setParts([]); toast.success("Bundle created");
        }}>Create bundle</Button>
        {s.bundles.map((x) => <div key={x.id} className="flex items-center justify-between border-t py-1"><span>{x.name} · {m(x.price)} · {x.barcode}<div className="text-xs text-muted-foreground">{x.items.map((i) => `${s.products.find((y) => y.id === i.productId)?.name} ×${i.qty}`).join(", ")} · sellable {sellable(s, BUNDLE + x.id)}</div></span>
          <input type="checkbox" aria-label={`Active ${x.name}`} checked={x.active} onChange={() => setState({ ...s, bundles: s.bundles.map((y) => y.id === x.id ? { ...y, active: !y.active } : y) })} /></div>)}
      </div>
    </div>
  );
}

function Products({ api }: { api: Api }) {
  const { state: s, setState } = api;
  const [q, setQ] = useState(""); const [cat, setCat] = useState("");
  const blank = { name: "", category: "Staples", brand: "", unit: "pcs" as Product["unit"], price: 0, cost: 0, vatPct: 0, barcode: "", reorder: 10 };
  const [f, setF] = useState(blank);
  const cats = [...new Set(s.products.map((p) => p.category))];
  const list = s.products.filter((p) => (!cat || p.category === cat) && `${p.name} ${p.sku} ${p.barcode} ${p.brand}`.toLowerCase().includes(q.toLowerCase()));
  const save = () => {
    if (!f.name || !f.barcode) return void toast.error("Name and barcode are required");
    if (s.products.some((p) => p.barcode === f.barcode)) return void toast.error("Barcode already used in this store");
    if (f.price < f.cost) toast.warning("Price is below cost");
    const id = uid("p");
    setState({ ...s, products: [...s.products, { ...f, id, sku: id.toUpperCase(), mrp: f.price, vatInclusive: false, weighable: ["kg", "g", "L", "ml"].includes(f.unit), active: true }] });
    setF(blank); toast.success("Product created");
  };
  const n = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.type === "number" ? +e.target.value : e.target.value });
  return (
    <div className="space-y-4">
      <div className="panel grid gap-2 p-4 sm:grid-cols-4 lg:grid-cols-9">
        <Input placeholder="Name" value={f.name} onChange={n("name")} />
        <Input placeholder="Barcode" value={f.barcode} onChange={n("barcode")} />
        <Input placeholder="Category" value={f.category} onChange={n("category")} />
        <Input placeholder="Brand" value={f.brand} onChange={n("brand")} />
        <select className={sel} value={f.unit} onChange={(e) => setF({ ...f, unit: e.target.value as Product["unit"] })}>{["pcs", "kg", "g", "L", "ml", "pack"].map((u) => <option key={u}>{u}</option>)}</select>
        <Input type="number" placeholder="Cost" aria-label="Cost" value={f.cost} onChange={n("cost")} />
        <Input type="number" placeholder="Price" aria-label="Price" value={f.price} onChange={n("price")} />
        <Input type="number" placeholder="VAT %" aria-label="VAT %" value={f.vatPct} onChange={n("vatPct")} />
        <Button variant="hero" onClick={save}>Add product</Button>
      </div>
      <PricingAndBundles api={api} />
      <div className="flex gap-2"><Input placeholder="Search name, SKU, barcode, brand" value={q} onChange={(e) => setQ(e.target.value)} /><select className={sel} value={cat} onChange={(e) => setCat(e.target.value)}><option value="">All categories</option>{cats.map((c) => <option key={c}>{c}</option>)}</select></div>
      <div className="panel overflow-x-auto p-2">
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-muted-foreground"><tr><th className="p-2">Product</th><th>Barcode</th><th>Category</th><th>Cost</th><th>Price</th><th>VAT</th><th>Stock</th><th>Active</th><th /></tr></thead>
          <tbody>{list.map((p) => (
            <tr key={p.id} className="border-t">
              <td className="p-2">{p.name}<div className="text-xs text-muted-foreground">{p.brand} · {p.unit}</div></td><td className="font-mono text-xs">{p.barcode}</td><td>{p.category}</td>
              <td>{m(p.cost)}</td>
              <td><Input aria-label={`Price ${p.name}`} type="number" className="h-7 w-24" value={p.price} onChange={(e) => setState({ ...s, products: s.products.map((x) => (x.id === p.id ? { ...x, price: +e.target.value } : x)) })} /></td>
              <td>{p.vatPct}%</td><td>{stockOf(s.batches, p.id, today())}</td>
              <td><input type="checkbox" aria-label={`Active ${p.name}`} checked={p.active} onChange={() => setState({ ...s, products: s.products.map((x) => (x.id === p.id ? { ...x, active: !x.active } : x)) })} /></td>
              <td><button className="text-xs text-destructive" onClick={() => stockOf(s.batches, p.id, today(), true) > 0 ? toast.error("Has stock — deactivate instead") : setState({ ...s, products: s.products.filter((x) => x.id !== p.id) })}>Delete</button></td>
            </tr>))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Inventory({ api }: { api: Api }) {
  const { state: s, setState } = api;
  const t = today();
  const [pid, setPid] = useState(s.products[0]?.id ?? ""); const [qty, setQty] = useState(0); const [reason, setReason] = useState<"adjustment" | "damage">("adjustment");
  const name = (id: string) => s.products.find((p) => p.id === id)?.name ?? id;
  const adjust = () => {
    if (!qty) return;
    const b = s.batches.filter((x) => x.productId === pid && x.expiry >= t).sort((a, c) => c.expiry.localeCompare(a.expiry))[0];
    if (!b) return void toast.error("No sellable batch to adjust");
    if (b.qty + qty < 0) return void toast.error("Adjustment would make stock negative");
    setState({ ...s, batches: s.batches.map((x) => (x.id === b.id ? { ...x, qty: x.qty + qty } : x)), moves: [{ id: uid("mv"), at: new Date().toISOString(), productId: pid, batchId: b.id, qty, type: reason, ref: "manual" }, ...s.moves] });
    setQty(0); toast.success("Stock adjusted");
  };
  const writeOff = (id: string) => {
    const b = s.batches.find((x) => x.id === id);
    if (!b) return;
    setState({ ...s, batches: s.batches.map((x) => (x.id === id ? { ...x, qty: 0 } : x)), moves: [{ id: uid("mv"), at: new Date().toISOString(), productId: b.productId, batchId: id, qty: -b.qty, type: "damage", ref: "expiry write-off" }, ...s.moves] });
  };
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="panel space-y-2 p-4">
        <SectionTitle>Stock adjustment</SectionTitle>
        <div className="flex flex-wrap gap-2">
          <select className={sel} value={pid} onChange={(e) => setPid(e.target.value)}>{s.products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
          <Input aria-label="Adjust quantity" className="w-24" type="number" value={qty} onChange={(e) => setQty(+e.target.value)} />
          <select className={sel} value={reason} onChange={(e) => setReason(e.target.value as never)}><option value="adjustment">Count correction</option><option value="damage">Damage</option></select>
          <Button onClick={adjust}>Apply</Button>
        </div>
        <label className="block text-sm">Near-expiry window (days)<Input type="number" value={s.nearDays} onChange={(e) => setState({ ...s, nearDays: +e.target.value })} /></label>
      </div>
      <div className="panel p-4">
        <SectionTitle>Expired & near-expiry batches</SectionTitle>
        {[...expired(s.batches, t), ...nearExpiry(s.batches, t, s.nearDays)].map((b) => (
          <div key={b.id} className="flex items-center justify-between border-t py-1 text-sm">
            <span>{name(b.productId)} · {b.qty} · exp {b.expiry}</span>
            {b.expiry < t ? <Button size="sm" variant="outline" onClick={() => writeOff(b.id)}>Write off</Button> : <span className="chip">expiring</span>}
          </div>
        ))}
      </div>
      <div className="panel p-4 lg:col-span-2">
        <SectionTitle>Batches (FEFO order)</SectionTitle>
        <table className="w-full text-sm"><tbody>
          {[...s.batches].filter((b) => b.qty > 0).sort((a, b) => a.productId.localeCompare(b.productId) || a.expiry.localeCompare(b.expiry)).map((b) => (
            <tr key={b.id} className={cn("border-t", b.expiry < t && "text-destructive")}><td className="py-1">{name(b.productId)}</td><td className="font-mono text-xs">{b.id}</td><td>{b.qty}</td><td>{m(b.cost)}</td><td>exp {b.expiry}</td></tr>
          ))}
        </tbody></table>
        <SectionTitle>Stock ledger</SectionTitle>
        <div className="max-h-56 overflow-auto text-xs">{s.moves.slice(0, 50).map((mv) => <div key={mv.id} className="border-t py-0.5">{mv.at.slice(0, 16)} · {mv.type} · {name(mv.productId)} · {mv.qty > 0 ? "+" : ""}{mv.qty} · {mv.ref}</div>)}</div>
      </div>
    </div>
  );
}

function Purchases({ api }: { api: Api }) {
  const { state: s, setState } = api;
  const [sup, setSup] = useState(s.suppliers[0]?.id ?? ""); const [pid, setPid] = useState(s.products[0]?.id ?? ""); const [qty, setQty] = useState(10);
  const [newSup, setNewSup] = useState(""); const [expiry, setExpiry] = useState(new Date(Date.now() + 180 * 864e5).toISOString().slice(0, 10));
  const [payAmt, setPayAmt] = useState(0);
  const create = () => {
    const p = s.products.find((x) => x.id === pid);
    if (!p) return;
    setState({ ...s, pos: [{ id: uid("PO"), supplierId: sup, status: "draft", at: new Date().toISOString(), lines: [{ productId: pid, qty, received: 0, cost: p.cost }] }, ...s.pos] });
  };
  const setStatus = (id: string, status: "ordered" | "cancelled") => setState({ ...s, pos: s.pos.map((p) => (p.id === id ? { ...p, status } : p)) });
  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="panel space-y-2 p-4">
          <SectionTitle>New purchase order</SectionTitle>
          <div className="flex flex-wrap gap-2">
            <select className={sel} value={sup} onChange={(e) => setSup(e.target.value)}>{s.suppliers.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
            <select className={sel} value={pid} onChange={(e) => setPid(e.target.value)}>{s.products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
            <Input aria-label="PO quantity" className="w-20" type="number" value={qty} onChange={(e) => setQty(+e.target.value)} />
            <Button onClick={create}>Create draft</Button>
          </div>
          <div className="flex gap-2"><Input placeholder="New supplier name" value={newSup} onChange={(e) => setNewSup(e.target.value)} /><Button variant="soft" onClick={() => { if (newSup) { setState({ ...s, suppliers: [...s.suppliers, { id: uid("s"), name: newSup, phone: "", payable: 0 }] }); setNewSup(""); } }}>Add supplier</Button></div>
          <label className="block text-sm">Expiry for received goods<Input type="date" value={expiry} onChange={(e) => setExpiry(e.target.value)} /></label>
        </div>
        <div className="panel p-4">
          <SectionTitle>Supplier payables</SectionTitle>
          <Input aria-label="Payment amount" type="number" className="mb-2 w-32" value={payAmt} onChange={(e) => setPayAmt(+e.target.value)} />
          {s.suppliers.map((x) => (
            <div key={x.id} className="flex items-center justify-between border-t py-1 text-sm"><span>{x.name}</span><span className="font-mono">{m(x.payable)}</span>
              <Button size="sm" variant="outline" disabled={!payAmt || payAmt > x.payable} onClick={() => setState({ ...s, suppliers: s.suppliers.map((y) => (y.id === x.id ? { ...y, payable: y.payable - payAmt } : y)) })}>Pay</Button></div>
          ))}
        </div>
      </div>
      <div className="panel p-4">
        <SectionTitle>Purchase orders</SectionTitle>
        {s.pos.length === 0 && <div className="text-sm text-muted-foreground">No purchase orders yet.</div>}
        {s.pos.map((po) => (
          <div key={po.id} className="flex flex-wrap items-center gap-2 border-t py-2 text-sm">
            <span className="font-mono">{po.id}</span><StatusPill status={po.status} />
            <span>{s.suppliers.find((x) => x.id === po.supplierId)?.name}</span>
            <span>{po.lines.map((l) => `${s.products.find((p) => p.id === l.productId)?.name} ${l.received}/${l.qty}`).join(", ")}</span>
            <span className="ms-auto flex gap-1">
              {po.status === "draft" && <Button size="sm" onClick={() => setStatus(po.id, "ordered")}>Send to supplier</Button>}
              {(po.status === "ordered" || po.status === "partial") && <>
                <Button size="sm" variant="soft" onClick={() => { try { setState(receivePO(s, po.id, Object.fromEntries(po.lines.map((l) => [l.productId, Math.ceil((l.qty - l.received) / 2)])), expiry)); } catch (e) { err(e); } }}>Receive half (GRN)</Button>
                <Button size="sm" variant="hero" onClick={() => { try { setState(receivePO(s, po.id, Object.fromEntries(po.lines.map((l) => [l.productId, l.qty])), expiry)); toast.success("Goods received into new batch"); } catch (e) { err(e); } }}>Receive all</Button>
              </>}
              {(po.status === "draft" || po.status === "ordered") && <Button size="sm" variant="outline" onClick={() => setStatus(po.id, "cancelled")}>Cancel</Button>}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Customers({ api }: { api: Api }) {
  const { state: s, setState } = api;
  const [name, setName] = useState(""); const [phone, setPhone] = useState(""); const [collect, setCollect] = useState(0);
  return (
    <div className="space-y-4">
      <div className="panel flex flex-wrap gap-2 p-4">
        <Input className="w-48" placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
        <Input className="w-40" placeholder="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <Button variant="hero" onClick={() => { if (!name || !phone) return void toast.error("Name and phone required"); if (s.customers.some((c) => c.phone === phone)) return void toast.error("Phone already registered"); setState({ ...s, customers: [...s.customers, { id: uid("c"), name, phone, points: 0, credit: 0, creditLimit: 2000 }] }); setName(""); setPhone(""); }}>Add customer</Button>
        <label className="ms-auto text-sm">Earn rate % of paid amount<Input type="number" step="0.5" className="w-24" value={s.earnPct} onChange={(e) => setState({ ...s, earnPct: +e.target.value })} /></label>
      </div>
      <div className="panel p-4 text-sm">
        <div className="mb-2 text-xs text-muted-foreground">100 points = 1 BDT. Collect due: <Input aria-label="Collect amount" type="number" className="inline-block h-7 w-24" value={collect} onChange={(e) => setCollect(+e.target.value)} /></div>
        {s.customers.map((c) => (
          <div key={c.id} className="flex flex-wrap items-center gap-3 border-t py-1.5">
            <span className="w-40 font-medium">{c.name}</span><span className="font-mono text-xs">{c.phone}</span>
            <span>{c.points} pts ({m(c.points / 100)})</span><span>due {m(c.credit)} / limit {m(c.creditLimit)}</span>
            <Button size="sm" variant="outline" className="ms-auto" disabled={!collect || collect > c.credit} onClick={() => setState({ ...s, customers: s.customers.map((x) => (x.id === c.id ? { ...x, credit: x.credit - collect } : x)) })}>Collect due</Button>
          </div>
        ))}
      </div>
    </div>
  );
}

function Promotions({ api }: { api: Api }) {
  const { state: s, setState } = api;
  const [f, setF] = useState({ name: "", kind: "percent" as "percent" | "fixed" | "bogo", value: 10, scope: "category" as "category" | "product", target: "Staples", days: 7 });
  const targets = f.scope === "category" ? [...new Set(s.products.map((p) => p.category))] : s.products.map((p) => p.id);
  return (
    <div className="space-y-4">
      <div className="panel flex flex-wrap gap-2 p-4">
        <Input className="w-48" placeholder="Promotion name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <select className={sel} value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value as never })}><option value="percent">% off</option><option value="fixed">Fixed off per unit</option><option value="bogo">Buy 2 get 1</option></select>
        {f.kind !== "bogo" && <Input aria-label="Promotion value" type="number" className="w-20" value={f.value} onChange={(e) => setF({ ...f, value: +e.target.value })} />}
        <select className={sel} value={f.scope} onChange={(e) => setF({ ...f, scope: e.target.value as never, target: "" })}><option value="category">Category</option><option value="product">Product</option></select>
        <select className={sel} value={f.target} onChange={(e) => setF({ ...f, target: e.target.value })}><option value="">Choose…</option>{targets.map((x) => <option key={x} value={x}>{s.products.find((p) => p.id === x)?.name ?? x}</option>)}</select>
        <Input aria-label="Days" type="number" className="w-20" value={f.days} onChange={(e) => setF({ ...f, days: +e.target.value })} />
        <Button variant="hero" onClick={() => { if (!f.name || !f.target) return void toast.error("Name and target required"); setState({ ...s, promos: [...s.promos, { id: uid("pr"), name: f.name, kind: f.kind, value: f.value, buy: 2, get: 1, scope: f.scope, target: f.target, from: today(), to: new Date(Date.now() + f.days * 864e5).toISOString().slice(0, 10), active: true }] }); }}>Create promotion</Button>
      </div>
      <div className="panel p-4 text-sm">
        <div className="mb-2 text-xs text-muted-foreground">Only the single best promotion applies to each line.</div>
        {s.promos.map((p) => (
          <div key={p.id} className="flex items-center gap-3 border-t py-1.5"><span className="w-48 font-medium">{p.name}</span><span>{p.kind}{p.kind !== "bogo" ? ` ${p.value}` : ""}</span><span>{p.scope}: {p.target}</span><span className="text-xs">{p.from} → {p.to}</span>
            <input className="ms-auto" type="checkbox" aria-label={`Active ${p.name}`} checked={p.active} onChange={() => setState({ ...s, promos: s.promos.map((x) => (x.id === p.id ? { ...x, active: !x.active } : x)) })} /></div>
        ))}
      </div>
    </div>
  );
}

function PosDeliveries({ api }: { api: Api }) {
  const { state: s, setState } = api;
  const list = s.sales.filter((x) => x.delivery && !x.voided);
  const upd = (id: string, patch: Partial<NonNullable<GroceryState["sales"][number]["delivery"]>>) =>
    setState({ ...s, sales: s.sales.map((x) => (x.id === id && x.delivery ? { ...x, delivery: { ...x.delivery, ...patch } } : x)) });
  return (
    <div className="panel p-4 text-sm">
      <SectionTitle>POS home deliveries</SectionTitle>
      {list.length === 0 && <div className="text-muted-foreground">No POS home-delivery sales yet.</div>}
      {list.map((x) => { const d = x.delivery; if (!d) return null; const nx = nextDelivery(d.status); return (
        <div key={x.id} className="flex flex-wrap items-center gap-2 border-t py-2">
          <span className="font-mono">{x.id}</span><StatusPill status={d.status} /><span>{d.name} · {d.phone}</span><span className="text-xs">{d.address}, {d.area} · {d.distanceKm} km</span><span>{m(x.total)} (delivery {m(x.shipping ?? 0)})</span>
          <span className="ms-auto flex gap-1">
            {d.mode && <span className="chip">{FULFILMENT_LABEL[d.mode]}</span>}
            {d.status !== "delivered" && <select aria-label={`Rider for ${x.id}`} className={cn(sel, "h-8")} value={d.rider ?? ""} onChange={(e) => upd(x.id, { rider: e.target.value })}><option value="">{d.rider ? "Replace rider…" : "Assign rider…"}</option>{s.riders.map((r) => <option key={r.id} value={r.name}>{r.name}</option>)}</select>}
            {nx && <Button size="sm" onClick={() => { if (nx === "assigned" && !d.rider) return void toast.error("Enter a rider first"); upd(x.id, { status: nx }); }}>→ {nx.replace(/_/g, " ")}</Button>}
          </span>
        </div>); })}
    </div>
  );
}

function Orders({ api }: { api: Api }) {
  const { state: s, setState } = api;
  const [cust, setCust] = useState(""); const [slot, setSlot] = useState(s.slots[0]?.id ?? "");
  const booked = (id: string) => s.orders.filter((o) => o.slot === id && o.status !== "cancelled").length;
  const upd = (id: string, patch: Partial<GroceryState["orders"][number]>) => setState({ ...s, orders: s.orders.map((o) => (o.id === id ? { ...o, ...patch } : o)) });
  return (
    <div className="space-y-4">
      <div className="panel flex flex-wrap gap-2 p-4">
        <Input className="w-56" placeholder="Customer & area" value={cust} onChange={(e) => setCust(e.target.value)} />
        <select className={sel} value={slot} onChange={(e) => setSlot(e.target.value)}>{s.slots.map((x) => <option key={x.id} value={x.id}>{x.label} ({booked(x.id)}/{x.capacity})</option>)}</select>
        <Button variant="hero" onClick={() => { const sl = s.slots.find((x) => x.id === slot); if (!sl) return; if (!cust) return void toast.error("Customer required"); if (!slotAvailable(sl.capacity, booked(slot))) return void toast.error("Delivery slot is full"); setState({ ...s, orders: [{ id: uid("ON"), customer: cust, slot, total: 500, status: "pending" }, ...s.orders] }); setCust(""); }}>Book marketplace order</Button>
      </div>
      <div className="panel p-4 text-sm">
        {s.orders.map((o) => {
          const nx = nextStatus(o.status);
          return (
            <div key={o.id} className="flex flex-wrap items-center gap-2 border-t py-2">
              <span className="font-mono">{o.id}</span><StatusPill status={o.status} /><span>{o.customer}</span><span className="text-xs">{s.slots.find((x) => x.id === o.slot)?.label}</span><span>{m(o.total)}</span>
              {o.substitution && <span className="chip">Substitution: {o.substitution} <button className="ms-1 text-success" onClick={() => upd(o.id, { substitution: undefined })}>approve</button></span>}
              <span className="ms-auto flex gap-1">
                {nx && <Button size="sm" onClick={() => upd(o.id, { status: nx })}>→ {nx.replace(/_/g, " ")}</Button>}
                {canCancel(o.status) && <Button size="sm" variant="outline" onClick={() => upd(o.id, { status: "cancelled" })}>Cancel</Button>}
              </span>
            </div>
          );
        })}
      </div>
      <PosDeliveries api={api} />
    </div>
  );
}

function Reports({ api }: { api: Api }) {
  const s = api.state;
  const t = today();
  const sales = s.sales.filter((x) => !x.returned && !x.voided);
  const revenue = sales.reduce((a, x) => a + x.total, 0) - s.returns.filter((r) => r.saleId && !s.sales.find((x) => x.id === r.saleId)?.returned).reduce((a, r) => a + r.value, 0);
  const cogs = sales.reduce((a, x) => a + x.lines.reduce((b, l) => b + l.cost, 0), 0);
  const byCat = new Map<string, number>(); const byProd = new Map<string, number>();
  sales.forEach((x) => x.lines.forEach((l) => { const p = s.products.find((y) => y.id === l.productId); byCat.set(p?.category ?? "?", (byCat.get(p?.category ?? "?") ?? 0) + l.net); byProd.set(p?.name ?? "?", (byProd.get(p?.name ?? "?") ?? 0) + l.qty); }));
  const expLoss = s.moves.filter((mv) => mv.type === "damage").reduce((a, mv) => a + Math.abs(mv.qty) * (s.batches.find((b) => b.id === mv.batchId)?.cost ?? 0), 0);
  const byCashier = new Map<string, number>(); sales.forEach((x) => byCashier.set(x.cashier, (byCashier.get(x.cashier) ?? 0) + x.total));
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi label="Revenue" value={m(revenue)} hint={`${sales.length} invoices`} />
        <Kpi label="Gross profit (FEFO cost)" value={m(revenue - cogs)} />
        <Kpi label="VAT collected" value={m(sales.reduce((a, x) => a + x.vat, 0))} />
        <Kpi label="Damage / expiry loss" value={m(expLoss)} />
        <Kpi label="Stock valuation" value={m(stockValuation(s.batches, t))} />
        <Kpi label="Supplier dues" value={m(s.suppliers.reduce((a, x) => a + x.payable, 0))} />
        <Kpi label="Customer dues" value={m(s.customers.reduce((a, x) => a + x.credit, 0))} />
        <Kpi label="Points liability" value={m(s.customers.reduce((a, x) => a + x.points, 0) / 100)} />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="panel p-4 text-sm"><SectionTitle>Sales by category</SectionTitle>{[...byCat].map(([k, v]) => <div key={k} className="flex justify-between border-t py-1"><span>{k}</span><span>{m(v)}</span></div>)}</div>
        <div className="panel p-4 text-sm"><SectionTitle>Top sellers (qty)</SectionTitle>{[...byProd].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => <div key={k} className="flex justify-between border-t py-1"><span>{k}</span><span>{v}</span></div>)}</div>
        <div className="panel p-4 text-sm"><SectionTitle>Cashier performance</SectionTitle>{[...byCashier].map(([k, v]) => <div key={k} className="flex justify-between border-t py-1"><span>{k}</span><span>{m(v)}</span></div>)}</div>
      </div>
      <SalesList api={api} />
    </div>
  );
}

function ReconcileBtn({ api, saleId }: { api: Api; saleId: string }) {
  const { state: s, setState } = api;
  const [pid, setPid] = useState(s.products[0]?.id ?? "");
  return (<span className="flex gap-1"><select aria-label="Reconcile product" className={cn(sel, "h-8")} value={pid} onChange={(e) => setPid(e.target.value)}>{s.products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
    <Button size="sm" variant="outline" onClick={() => { try { setState(reconcileManual(s, saleId, pid)); toast.success("Adjusted to inventory (separate stock movement)"); } catch (e) { err(e); } }}>Adjust to inventory</Button></span>);
}

function SalesList({ api }: { api: Api }) {
  const { state: s, setState } = api;
  return (
    <div className="panel p-4 text-sm">
      <SectionTitle>Invoices & returns</SectionTitle>
      {s.sales.length === 0 && <div className="text-muted-foreground">No sales yet — use POS.</div>}
      {s.sales.map((x) => (
        <div key={x.id} className="flex flex-wrap items-center gap-3 border-t py-1.5">
          <span className="font-mono">{x.id}</span><span>{x.at.slice(0, 16).replace("T", " ")}</span><span>{m(x.total)}</span><span>{x.pays.map((p) => p.method).join("+")}</span>
          {x.stockPosted === false && !x.voided && !x.returned && !Object.keys(x.returnedQty ?? {}).length && !s.moves.some((m) => m.ref === `Manual sale reconciliation ${x.id}`) && <ReconcileBtn api={api} saleId={x.id} />}
          {s.moves.some((m) => m.ref === `Manual sale reconciliation ${x.id}`) && <span className="chip">Stock reconciled</span>}
          {x.synced === false && x.uuid && <Button size="sm" variant="outline" onClick={() => { if (!x.uuid) return; const r = syncSale(s, x.uuid); setState(r.state); toast[r.duplicate ? "info" : "success"](r.duplicate ? "Demo replay — no duplicate" : "Demo sync recorded locally; no server connected"); }}>Demo sync</Button>}
          {x.voided ? <span className="chip text-destructive">void</span> : x.returned ? <span className="chip text-destructive">returned</span> : Object.keys(x.returnedQty ?? {}).length ? <span className="chip ms-auto">partly returned — use Returns tab</span> : <Button size="sm" variant="outline" className="ms-auto" onClick={() => { try { setState(refund(s, x.id)); toast.success("Refunded; stock restored to its batches"); } catch (e) { err(e); } }}>Return / refund</Button>}
        </div>
      ))}
    </div>
  );
}

function printReceipt(s: GroceryState, saleId: string) {
  const x = s.sales.find((y) => y.id === saleId);
  if (!x) return;
  const name = (id: string) => x.lines.find((l) => l.productId === id)?.name ?? catalog(s).find((p) => p.id === id)?.name ?? id;
  const escape = (value: string) => value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);
  const w = window.open("", "_blank", "width=380,height=600");
  if (!w) return void toast.error("Allow pop-ups to print");
  const rows = x.lines.map((l) => `<tr><td>${escape(name(l.productId))} ×${l.qty}</td><td style="text-align:right">${l.net.toFixed(2)}</td></tr>`).join("");
  w.document.write(`<pre style="font:12px monospace">Sylhet Fresh Mart\n${x.id}\n${x.at.slice(0, 16).replace("T", " ")}</pre><table style="width:100%;font:12px monospace">${rows}<tr><td>VAT</td><td style="text-align:right">${x.vat.toFixed(2)}</td></tr>${x.shipping ? `<tr><td>Delivery</td><td style="text-align:right">${x.shipping.toFixed(2)}</td></tr>` : ""}<tr><td><b>Total BDT</b></td><td style="text-align:right"><b>${x.total.toFixed(2)}</b></td></tr></table><pre style="font:12px monospace">${x.pays.map((p) => `${p.method} ${p.amount.toFixed(2)}`).join("\n")}${x.pointsEarned ? `\n+${x.pointsEarned} points` : ""}\nThank you!</pre>`);
  w.document.close(); w.print();
}

function Returns({ api }: { api: Api }) {
  const { state: s, setState } = api;
  const [q, setQ] = useState(""); const [saleId, setSaleId] = useState("");
  const [qty, setQty] = useState<Record<string, number>>({});
  const [ex, setEx] = useState<CartLine[]>([]); const [exPid, setExPid] = useState(s.products[0]?.id ?? "");
  const [mode, setMode] = useState<"cash" | "wallet">("cash");
  const [direct, setDirect] = useState(false); const [cust, setCust] = useState(""); const [pin, setPin] = useState("");
  const sale = s.sales.find((x) => x.id === saleId);
  const name = (id: string) => sale?.lines.find((l) => l.productId === id)?.name ?? catalog(s).find((p) => p.id === id)?.name ?? id;
  const hits = q ? s.sales.filter((x) => !x.exchangeOf && !x.voided && x.id.toLowerCase().includes(q.toLowerCase())).slice(0, 6) : [];
  const items = Object.entries(qty).filter(([, v]) => v > 0).map(([productId, v]) => ({ productId, qty: v }));
  const submit = () => {
    try {
      const r = processReturn(s, { saleId: direct ? undefined : saleId || undefined, items, exchange: ex, mode, customerId: direct ? cust || undefined : undefined, managerPin: direct ? pin : undefined });
      setState(r.state); setQty({}); setEx([]); setPin("");
      toast.success(`${r.ret.id}: returned ${m(r.ret.value)} · ${r.ret.balance > 0 ? `customer paid ${m(r.ret.balance)}` : r.ret.balance < 0 ? `refund ${m(-r.ret.balance)} (${mode === "cash" ? "cash" : "store credit"})` : "even exchange"}`);
    } catch (e) { err(e); }
  };
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="panel space-y-3 p-4">
        <div className="flex gap-2"><Button size="sm" variant={direct ? "outline" : "hero"} onClick={() => { setDirect(false); setQty({}); }}>Return by invoice</Button><Button size="sm" variant={direct ? "hero" : "outline"} onClick={() => { setDirect(true); setSaleId(""); setQty({}); }}>Direct return (no invoice)</Button></div>
        {!direct ? <>
          <Input aria-label="Search invoice" placeholder="Search invoice number (INV-…)" value={q} onChange={(e) => setQ(e.target.value)} />
          {hits.map((x) => <button key={x.id} className="block w-full rounded border px-2 py-1 text-left text-xs hover:border-primary" onClick={() => { setSaleId(x.id); setQ(""); setQty({}); }}>{x.id} · {x.at.slice(0, 10)} · {m(x.total)}</button>)}
          {sale && <table className="w-full text-sm"><thead className="text-left text-xs text-muted-foreground"><tr><th>Item</th><th>Sold</th><th>Returned</th><th>Return now</th></tr></thead><tbody>
            {sale.lines.map((l) => { const done = sale.returnedQty?.[l.productId] ?? 0; const avail = returnableQty(l.qty, done); return (
              <tr key={l.productId} className="border-t"><td className="py-1">{name(l.productId)}<div className="text-xs text-muted-foreground">{m(l.net / l.qty)} each paid</div></td><td>{l.qty}</td><td>{done}</td>
                <td><Input aria-label={`Return qty ${name(l.productId)}`} type="number" className="h-7 w-20" min={0} max={avail} disabled={!avail} value={qty[l.productId] ?? 0} onChange={(e) => setQty({ ...qty, [l.productId]: Math.min(avail, Math.max(0, +e.target.value)) })} /></td></tr>); })}
          </tbody></table>}
        </> : <>
          <select aria-label="Return customer" className={cn(sel, "w-full")} value={cust} onChange={(e) => setCust(e.target.value)}><option value="">Choose customer (required)…</option>{s.customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          {s.products.map((p) => <div key={p.id} className="flex items-center justify-between border-t py-1 text-sm"><span>{p.name} · {m(p.price)}</span><Input aria-label={`Return qty ${p.name}`} type="number" className="h-7 w-20" value={qty[p.id] ?? 0} onChange={(e) => setQty({ ...qty, [p.id]: Math.max(0, +e.target.value) })} /></div>)}
          <Input aria-label="Manager PIN" type="password" placeholder="Manager PIN (demo: 1234)" value={pin} onChange={(e) => setPin(e.target.value)} />
        </>}
      </div>
      <div className="panel space-y-3 p-4">
        <SectionTitle>Exchange items (optional)</SectionTitle>
        <div className="flex gap-2"><select className={sel} value={exPid} onChange={(e) => setExPid(e.target.value)}>{s.products.filter((p) => p.active).map((p) => <option key={p.id} value={p.id}>{p.name} · {m(p.price)}</option>)}</select>
          <Button size="sm" onClick={() => setEx((c) => c.some((l) => l.productId === exPid) ? c.map((l) => l.productId === exPid ? { ...l, qty: l.qty + 1 } : l) : [...c, { productId: exPid, qty: 1, discount: 0 }])}>+ Add</Button></div>
        {ex.map((l) => <div key={l.productId} className="flex justify-between text-sm"><span>{name(l.productId)} ×{l.qty}</span><button className="text-destructive" onClick={() => setEx((c) => c.filter((x) => x.productId !== l.productId))}>✕</button></div>)}
        <label className="block text-sm">Refund method
          <select aria-label="Refund method" className={cn(sel, "w-full")} value={mode} onChange={(e) => setMode(e.target.value as never)}><option value="cash">Cash from register</option><option value="wallet">Store credit (customer wallet)</option></select></label>
        <div className="text-xs text-muted-foreground">Refund value = price actually paid. Earned points are reversed; redeemed points come back. Customer dues on the invoice are settled first. Cash needs an open register.</div>
        <Button variant="hero" className="w-full" disabled={!items.length || (!direct && !sale)} onClick={submit}>Confirm return{ex.length ? " & exchange" : ""}</Button>
        <SectionTitle>Return history</SectionTitle>
        {s.returns.map((r) => <div key={r.id} className="border-t py-1 text-xs">{r.id} · {r.saleId ?? "direct"} · {m(r.value)} · balance {m(r.balance)} · {r.mode}{r.pointsReversed ? ` · −${r.pointsReversed} pts` : ""}</div>)}
      </div>
    </div>
  );
}

function Registers({ api }: { api: Api }) {
  const { state: s, setState } = api;
  const [nm, setNm] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  return (
    <div className="space-y-4">
      <div className="panel flex flex-wrap gap-2 p-4">
        <Input className="w-56" placeholder="New register name" value={nm} onChange={(e) => setNm(e.target.value)} />
        <Button variant="hero" onClick={() => { if (!nm.trim()) return void toast.error("Name required"); if (s.registers.some((r) => r.name.toLowerCase() === nm.trim().toLowerCase())) return void toast.error("Name already used"); setState({ ...s, registers: [...s.registers, { id: uid("reg"), name: nm.trim(), status: "active" }] }); setNm(""); }}>Add register</Button>
      </div>
      <div className="panel p-4 text-sm">
        {s.registers.map((r) => {
          const ses = s.sessions.filter((x) => x.registerId === r.id); const isOpen = s.register.open && s.register.registerId === r.id;
          const sum = sessionSummary(s.sales.filter((x) => x.registerId === r.id && !x.voided));
          return (
            <div key={r.id} className="flex flex-wrap items-center gap-3 border-t py-2">
              <span className="w-44 font-medium">{r.name}</span><StatusPill status={isOpen ? "open" : r.status} />
              <span>{ses.length} sessions · {sum.count} sales · {m(sum.total)}</span>
              <span className="ms-auto flex gap-1">
                <Button size="sm" variant="outline" disabled={isOpen} onClick={() => setState({ ...s, registers: s.registers.map((x) => x.id === r.id ? { ...x, status: x.status === "active" ? "inactive" : "active" } : x) })}>{r.status === "active" ? "Deactivate" : "Activate"}</Button>
                <Button size="sm" variant="outline" disabled={!canDeleteRegister(isOpen, ses.length)} title="Only unused registers can be deleted" onClick={() => setState({ ...s, registers: s.registers.filter((x) => x.id !== r.id) })}>Delete</Button>
              </span>
            </div>
          );
        })}
      </div>
      <div className="panel p-4 text-sm">
        <SectionTitle>Sessions</SectionTitle>
        {s.sessions.length === 0 && <div className="text-muted-foreground">No sessions yet — open a register in POS.</div>}
        {s.sessions.map((x) => {
          const sum = sessionSummary(s.sales.filter((y) => y.sessionId === x.id && !y.voided));
          return (
            <div key={x.id} className="border-t py-1.5">
              <button className="flex w-full flex-wrap gap-3 text-left" onClick={() => setOpen(open === x.id ? null : x.id)}>
                <span className="font-mono text-xs">{x.id}</span><StatusPill status={x.status} /><span>{s.registers.find((r) => r.id === x.registerId)?.name}</span><span>{x.openedAt.slice(0, 16).replace("T", " ")}</span><span>{x.role}</span>
                <span className="ms-auto">{sum.count} sales · {m(sum.total)}{x.variance !== undefined ? ` · variance ${m(x.variance)}` : ""}</span>
              </button>
              {open === x.id && <div className="mt-1 rounded bg-surface-2 p-2 text-xs">Opening {m(x.opening)} · cash in {m(x.cashIn ?? 0)} · cash out {m(x.cashOut ?? 0)}{x.note ? ` · note: ${x.note}` : ""}{x.expected !== undefined && ` · expected ${m(x.expected)} · counted ${m(x.counted ?? 0)}`} · {Object.entries(sum.by).map(([k, v]) => `${k} ${m(v)}`).join(" · ") || "no payments"}</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
