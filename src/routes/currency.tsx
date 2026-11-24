import { createFileRoute } from "@tanstack/react-router";
import { ArrowRightLeft, RefreshCw } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { PageHeader, SectionTitle } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { BASE_CURRENCY, convert, CURRENCIES, DEFAULT_RATES, formatMoney } from "@/lib/admin/currency";
import { COUNTRIES } from "@/lib/admin/geo";
import { displayCurrency } from "@/lib/admin/scope";
import { useAdmin } from "@/lib/admin/store";

export const Route = createFileRoute("/currency")({
  head: () => ({
    meta: [
      { title: "Currency desk — AleefShop Orbit" },
      { name: "description", content: "Exchange rates, active currencies and a live converter for every AleefShop market." },
      { property: "og:title", content: "Currency desk — AleefShop Orbit" },
      { property: "og:description", content: "Exchange rates, active currencies and a live converter for every AleefShop market." },
    ],
  }),
  component: CurrencyPage,
});

function CurrencyPage() {
  const a = useAdmin();
  const cur = displayCurrency(a.scope);
  const [amount, setAmount] = useState("1000");
  const [from, setFrom] = useState(cur);
  const [to, setTo] = useState(cur === "USD" ? "BDT" : "USD");
  const n = Number(amount) || 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Base ${BASE_CURRENCY} · exchangerate-api snapshot`}
        title="Currency desk"
        desc="Every price, report and reward converts through the BDT base. Edit a rate here and the whole panel recalculates."
        actions={
          <Button
            variant="soft"
            onClick={() => { a.update((d) => ({ ...d, rates: { ...DEFAULT_RATES } }), "Rates reset to feed snapshot"); toast.success("Rates refreshed from feed snapshot"); }}
          >
            <RefreshCw /> Reset to feed
          </Button>
        }
      />

      <section className="hero-panel grid gap-4 p-6 md:grid-cols-[1fr_auto_1fr_auto] md:items-end">
        <label className="space-y-1.5">
          <span className="eyebrow">Amount</span>
          <div className="flex gap-2">
            <Input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" className="bg-surface font-mono" />
            <CurPick value={from} onChange={setFrom} />
          </div>
        </label>
        <Button variant="ghost" size="icon" onClick={() => { setFrom(to); setTo(from); }} aria-label="Swap currencies">
          <ArrowRightLeft />
        </Button>
        <label className="space-y-1.5">
          <span className="eyebrow">Converted</span>
          <div className="flex gap-2">
            <div className="flex h-9 flex-1 items-center rounded-md border bg-surface px-3 font-mono text-lg font-semibold text-saffron">
              {formatMoney(convert(n, from, to, a.rates), to)}
            </div>
            <CurPick value={to} onChange={setTo} />
          </div>
        </label>
        <div className="font-mono text-xs text-muted-foreground">
          1 {from} = {convert(1, from, to, a.rates).toFixed(4)} {to}
        </div>
      </section>

      <section className="panel overflow-x-auto p-5">
        <SectionTitle right={<span className="chip">display <b>{cur}</b></span>}>Rates & activation</SectionTitle>
        <table className="w-full min-w-[820px] text-sm">
          <thead className="text-xs text-muted-foreground">
            <tr className="border-b">
              {["Currency", "Markets", `Rate per 1 ${BASE_CURRENCY}`, "Per 1 USD", `1 ${cur} =`, "Active", ""].map((h) => (
                <th key={h} className="py-2 text-start font-medium">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {CURRENCIES.map((c) => {
              const active = a.activeCurrencies.includes(c.code);
              const markets = COUNTRIES.filter((x) => x.currency === c.code);
              return (
                <tr key={c.code} className="border-b last:border-0 hover:bg-surface">
                  <td className="py-2.5">
                    <div className="font-semibold">{c.symbol} {c.code}</div>
                    <div className="text-xs text-muted-foreground">{c.name}</div>
                  </td>
                  <td className="py-2.5">{markets.map((m) => m.flag).join(" ") || <span className="text-muted-foreground">—</span>}</td>
                  <td className="py-2.5">
                    <Input
                      className="h-8 w-28 bg-surface font-mono"
                      disabled={c.code === BASE_CURRENCY}
                      defaultValue={a.rates[c.code]}
                      onBlur={(e) => {
                        const v = Number(e.target.value);
                        if (v > 0 && v !== a.rates[c.code]) a.update((d) => ({ ...d, rates: { ...d.rates, [c.code]: v } }), `Rate ${c.code} → ${v}`);
                      }}
                      aria-label={`${c.code} rate`}
                    />
                  </td>
                  <td className="py-2.5 font-mono">{convert(1, "USD", c.code, a.rates).toFixed(3)}</td>
                  <td className="py-2.5 font-mono">{convert(1, cur, c.code, a.rates).toFixed(4)}</td>
                  <td className="py-2.5">
                    <Switch
                      checked={active}
                      onCheckedChange={(v) =>
                        a.update((d) => ({ ...d, activeCurrencies: v ? [...d.activeCurrencies, c.code] : d.activeCurrencies.filter((x) => x !== c.code) }), `${c.code} ${v ? "activated" : "deactivated"}`)
                      }
                      aria-label={`Activate ${c.code}`}
                    />
                  </td>
                  <td className="py-2.5 text-end">
                    <Button size="sm" variant={a.scope.currency === c.code ? "jade" : "soft"} onClick={() => a.setScope({ currency: c.code })} disabled={!active}>
                      {a.scope.currency === c.code ? "Displaying" : "Display"}
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </div>
  );
}

function CurPick({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="h-9 w-28 bg-surface"><SelectValue /></SelectTrigger>
      <SelectContent>
        {CURRENCIES.map((c) => <SelectItem key={c.code} value={c.code}>{c.code}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}
