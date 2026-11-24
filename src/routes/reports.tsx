import { createFileRoute } from "@tanstack/react-router";
import { Download, FileBarChart } from "lucide-react";
import { useState } from "react";

import { PageHeader, SectionTitle } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/admin/currency";
import { COUNTRIES, getCountry } from "@/lib/admin/geo";
import { summarize } from "@/lib/admin/metrics";
import { getModule, MODULES } from "@/lib/admin/modules";
import type { Store } from "@/lib/admin/network";
import { pointsEarned, resolveRewardRules } from "@/lib/admin/rewards";
import { useAdmin } from "@/lib/admin/store";
import { useScoped } from "@/lib/admin/use-scoped";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/reports")({
  head: () => ({
    meta: [
      { title: "Reports — AleefShop Orbit" },
      { name: "description", content: "Sales, settlement, reward and zone reports that follow the selected country, area, zone and module." },
      { property: "og:title", content: "Reports — AleefShop Orbit" },
      { property: "og:description", content: "Sales, settlement, reward and zone reports that follow the selected country, area, zone and module." },
    ],
  }),
  component: ReportsPage,
});

const REPORTS = [
  { id: "sales", name: "Sales by location", desc: "GMV, orders and AOV" },
  { id: "module", name: "Sales by ERP engine", desc: "Each engine's contribution" },
  { id: "rewards", name: "Reward accrual", desc: "Points accrued on settled GMV" },
  { id: "settlement", name: "Settlement & commission", desc: "Net revenue at blended take rate" },
] as const;
type RId = (typeof REPORTS)[number]["id"];

function ReportsPage() {
  const a = useAdmin();
  const { stores, currency } = useScoped();
  const [rid, setRid] = useState<RId>("sales");
  const { level, rows } = breakdown(a.scope, stores, rid);

  const table = rows.map(([label, list]) => {
    const s = summarize(list, currency, a.rates);
    const country = list[0]?.country ?? a.scope.country;
    const rules = resolveRewardRules(a.rewardGlobal, a.rewardOverrides, country);
    return { label, ...s, points: pointsEarned(s.gmv, currency, rules, a.rates) };
  });

  const exportCsv = () => {
    const head = [level, "stores", "orders", `gmv_${currency}`, `net_revenue_${currency}`, "points"];
    const body = table.map((r) => [r.label, r.stores, r.orders, r.gmv.toFixed(2), r.netRevenue.toFixed(2), r.points].join(","));
    const blob = new Blob([[head.join(","), ...body].join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const el = document.createElement("a");
    el.href = url;
    el.download = `aleefshop-${rid}-${a.scope.country ?? "global"}.csv`;
    el.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Grouped by ${level} · ${currency}`}
        title="Reports"
        desc="Reports drill one level below the current scope: Global by country, a country by its divisions, then districts, areas and stores."
        actions={<Button variant="hero" onClick={exportCsv}><Download /> Export CSV</Button>}
      />
      <div className="grid gap-3 md:grid-cols-4">
        {REPORTS.map((r) => (
          <button
            key={r.id}
            onClick={() => setRid(r.id)}
            className={cn("panel p-4 text-start transition-colors hover:border-primary/40", rid === r.id && "border-primary/60 shadow-glow")}
          >
            <FileBarChart className="size-5 text-primary" />
            <div className="mt-2 font-semibold">{r.name}</div>
            <div className="text-xs text-muted-foreground">{r.desc}</div>
          </button>
        ))}
      </div>
      <section className="panel overflow-x-auto p-5">
        <SectionTitle right={<span className="chip">{table.length} rows</span>}>{REPORTS.find((r) => r.id === rid)?.name}</SectionTitle>
        <table className="w-full min-w-[720px] text-sm">
          <thead className="text-xs text-muted-foreground">
            <tr className="border-b">
              {[level, "Stores", "Orders", "GMV", rid === "settlement" ? "Net revenue" : "AOV", rid === "rewards" ? "Points" : "Share"].map((h) => (
                <th key={h} className="py-2 text-start font-medium capitalize">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.map((r) => {
              const total = table.reduce((n, x) => n + x.gmv, 0) || 1;
              return (
                <tr key={r.label} className="border-b last:border-0 hover:bg-surface">
                  <td className="py-2.5 font-medium">{r.label}</td>
                  <td className="py-2.5 font-mono">{r.stores}</td>
                  <td className="py-2.5 font-mono">{r.orders.toLocaleString()}</td>
                  <td className="py-2.5 font-mono">{formatMoney(r.gmv, currency, { compact: true })}</td>
                  <td className="py-2.5 font-mono">{formatMoney(rid === "settlement" ? r.netRevenue : r.aov, currency, { compact: true })}</td>
                  <td className="py-2.5 font-mono">{rid === "rewards" ? r.points.toLocaleString() : `${((r.gmv / total) * 100).toFixed(1)}%`}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!table.length && <div className="py-6 text-center text-sm text-muted-foreground">No data in this scope.</div>}
      </section>
    </div>
  );
}

function breakdown(scope: ReturnType<typeof useAdmin>["scope"], stores: Store[], rid: RId): { level: string; rows: [string, Store[]][] } {
  const group = (key: (s: Store) => string) => {
    const m = new Map<string, Store[]>();
    for (const s of stores) m.set(key(s), [...(m.get(key(s)) ?? []), s]);
    return [...m.entries()].sort((x, y) => y[1].length - x[1].length);
  };
  if (rid === "module") return { level: "ERP engine", rows: group((s) => getModule(s.module)?.name ?? s.module).filter(([k]) => MODULES.some((m) => m.name === k)) };
  const c = getCountry(scope.country);
  if (!c) return { level: "country", rows: group((s) => { const x = COUNTRIES.find((y) => y.code === s.country)!; return `${x.flag} ${x.name}`; }) };
  if (scope.storeId || scope.areaId) return { level: "store", rows: group((s) => s.name) };
  if (scope.cityId) return { level: "area", rows: group((s) => s.areaName) };
  if (scope.regionId) return { level: c.level2, rows: group((s) => s.cityName) };
  return { level: c.level1, rows: group((s) => c.regions.find((r) => r.id === s.regionId)?.name ?? s.regionId) };
}
