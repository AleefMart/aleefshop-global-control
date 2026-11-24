import { createFileRoute, Link } from "@tanstack/react-router";
import { Activity, ArrowRight, Building2, Gift, ShoppingCart, Store as StoreIcon, Wallet } from "lucide-react";
import { useMemo } from "react";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";

import { Kpi, ModuleBadge, PageHeader, SectionTitle, Sparkline, StatusPill } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { formatMoney } from "@/lib/admin/currency";
import { COUNTRIES, getCountry } from "@/lib/admin/geo";
import { activityFor, series, summarize } from "@/lib/admin/metrics";
import { getModule, MODULES } from "@/lib/admin/modules";
import { STORES } from "@/lib/admin/network";
import { pointsEarned, resolveRewardRules } from "@/lib/admin/rewards";
import { filterStores } from "@/lib/admin/scope";
import { useAdmin } from "@/lib/admin/store";
import { useScoped } from "@/lib/admin/use-scoped";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Global command — AleefShop Orbit" },
      { name: "description", content: "Scope-aware dashboard for every AleefShop market, currency and ERP module." },
      { property: "og:title", content: "Global command — AleefShop Orbit" },
      { property: "og:description", content: "Scope-aware dashboard for every AleefShop market, currency and ERP module." },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const a = useAdmin();
  const { stores, summary, currency } = useScoped();
  const country = getCountry(a.scope.country);
  const mod = getModule(a.scope.module);
  const trend = useMemo(() => series(`${a.scope.country}-${a.scope.module}-${stores.length}`, summary.gmv), [a.scope, stores.length, summary.gmv]);
  const chart = trend.map((v, i) => ({ d: `D${i + 1}`, v }));
  const rules = resolveRewardRules(a.rewardGlobal, a.rewardOverrides, a.scope.country);
  const points = pointsEarned(summary.gmv, currency, rules, a.rates);
  const activity = activityFor(stores, 8);
  const scopeName = [country ? `${country.flag} ${country.name}` : "AleefShop global", mod?.name].filter(Boolean).join(" · ");

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={country ? `${country.region} control plane` : "Global control plane"}
        title={<>{scopeName} <span className="text-gradient-saffron">command</span></>}
        desc={`${summary.countries} markets · ${summary.stores} stores & sellers · ${summary.modules} ERP engines in this scope. Every number follows the filters above.`}
        actions={
          <>
            <Button variant="soft" asChild><Link to="/reports">Reports</Link></Button>
            <Button variant="hero" asChild><Link to="/countries"><Building2 /> Country businesses</Link></Button>
          </>
        }
      />

      <section className="hero-panel grid gap-6 p-6 md:grid-cols-[1fr_1.2fr] md:p-8 animate-rise">
        <div>
          <span className="chip !border-saffron/40 !text-saffron">● {a.t("gmv")} · trailing 30 days · {currency}</span>
          <div className="mt-4 font-display text-5xl font-extrabold md:text-6xl">{formatMoney(summary.gmv, currency, { compact: true })}</div>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <span className="text-success">▲ 14.2% vs previous</span>
            <span>{summary.orders.toLocaleString()} {a.t("orders").toLowerCase()}</span>
            <span>AOV {formatMoney(summary.aov, currency)}</span>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              [`${summary.countries}/${COUNTRIES.length}`, "markets"],
              [summary.stores.toLocaleString(), "stores"],
              [summary.sellers.toLocaleString(), "sellers"],
              [summary.modules, a.t("activeModules").toLowerCase()],
            ].map(([v, l]) => (
              <div key={String(l)}>
                <div className="font-mono text-xl font-semibold">{v}</div>
                <div className="eyebrow !text-[0.6rem]">{l}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="h-48 md:h-auto">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chart} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="gmvFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--color-saffron)" stopOpacity={0.45} />
                  <stop offset="100%" stopColor="var(--color-saffron)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="d" hide />
              <Tooltip
                contentStyle={{ background: "var(--color-popover)", border: "1px solid var(--color-border)", borderRadius: 8, fontSize: 12 }}
                formatter={(v: number) => formatMoney(v, currency)}
              />
              <Area type="monotone" dataKey="v" stroke="var(--color-saffron)" strokeWidth={2} fill="url(#gmvFill)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi icon={<Wallet className="size-4" />} label="Net revenue" value={formatMoney(summary.netRevenue, currency, { compact: true })} hint="blended take rate 18.4%" delta={9.1} />
        <Kpi icon={<ShoppingCart className="size-4" />} label="Orders today" value={Math.round(summary.orders / 30).toLocaleString()} hint="across storefronts in scope" delta={6.3} />
        <Kpi icon={<StoreIcon className="size-4" />} label="Active stores" value={`${summary.active}/${summary.stores}`} hint="pending + suspended excluded" delta={2.4} />
        <Kpi icon={<Gift className="size-4" />} label="Reward points accrued" value={points.toLocaleString()} hint={`${rules.earnPointsPerUSD} pt / USD · 1 pt = ${formatMoney(rules.pointValueUSD, "USD")}`} delta={11.8} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        {!country ? <CountryBoard /> : <RegionBreakdown />}
        <div className="space-y-6">
          <ModuleMix />
          <section className="panel p-5">
            <SectionTitle right={<Activity className="size-4 text-muted-foreground" />}>{a.t("activity")}</SectionTitle>
            <ul className="space-y-3">
              {activity.map((e) => {
                const m = getModule(e.store.module)!;
                return (
                  <li key={e.id} className="flex items-start gap-3 text-sm">
                    <ModuleBadge m={m} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate"><b className="font-semibold">{e.store.name}</b> <span className="text-muted-foreground">{e.text}</span></div>
                      <div className="text-xs text-muted-foreground">{e.store.cityName}, {e.store.country} · {e.minutes} min ago</div>
                    </div>
                  </li>
                );
              })}
              {activity.length === 0 && <li className="text-sm text-muted-foreground">No activity in this scope.</li>}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}

function CountryBoard() {
  const a = useAdmin();
  const { currency } = useScoped();
  return (
    <section className="panel p-5">
      <SectionTitle right={<Link to="/countries" className="text-xs text-muted-foreground hover:text-foreground">All {COUNTRIES.length} markets →</Link>}>
        Country business board
      </SectionTitle>
      <div className="grid gap-3 md:grid-cols-2">
        {COUNTRIES.map((c) => {
          const status = a.countryStatus[c.code] ?? c.status;
          const cs = filterStores({ ...a.scope, country: c.code }, STORES, a.zones, a.matrix);
          const sum = summarize(cs, currency, a.rates);
          const on = a.matrix[c.code] ?? [];
          return (
            <div key={c.code} className="rounded-xl border bg-surface p-4 transition-colors hover:border-primary/40">
              <div className="flex items-start gap-3">
                <span className="text-2xl">{c.flag}</span>
                <button className="min-w-0 flex-1 text-start" onClick={() => a.setScope({ country: c.code })}>
                  <div className="truncate font-semibold">{c.name}</div>
                  <div className="font-mono text-[0.65rem] uppercase tracking-wider text-muted-foreground">{c.code} · {c.region} · {c.currency}</div>
                </button>
                <Switch
                  checked={status !== "paused"}
                  aria-label={`Trading in ${c.name}`}
                  onCheckedChange={(v) =>
                    a.update((d) => ({ ...d, countryStatus: { ...d.countryStatus, [c.code]: v ? "live" : "paused" } }), `${c.name} ${v ? "resumed" : "paused"}`)
                  }
                />
              </div>
              <div className="mt-2 flex items-center gap-2">
                <StatusPill status={status} />
                <span className="chip uppercase">{c.plan}</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-1">
                {MODULES.map((m) => <ModuleBadge key={m.id} m={m} size="sm" off={!on.includes(m.id)} />)}
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 border-t pt-3 text-xs">
                <div><div className="eyebrow !text-[0.55rem]">Stores</div><div className="font-mono">{sum.stores}</div></div>
                <div><div className="eyebrow !text-[0.55rem]">GMV</div><div className="font-mono">{formatMoney(sum.gmv, currency, { compact: true })}</div></div>
                <div className="flex items-end justify-end"><Sparkline data={series(c.code, sum.gmv, 14)} className="h-6 w-16" /></div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function RegionBreakdown() {
  const a = useAdmin();
  const { stores, currency } = useScoped();
  const c = getCountry(a.scope.country)!;
  const rows = c.regions.map((r) => {
    const rs = stores.filter((s) => s.regionId === r.id);
    return { r, ...summarize(rs, currency, a.rates) };
  });
  return (
    <section className="panel p-5">
      <SectionTitle right={<span className="chip">{c.level1} → {c.level2} → Area</span>}>
        {c.flag} {c.name} by {c.level1.toLowerCase()}
      </SectionTitle>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-start text-xs text-muted-foreground">
            <tr className="border-b">
              <th className="py-2 text-start font-medium">{c.level1}</th>
              <th className="py-2 text-start font-medium">{c.level2}s</th>
              <th className="py-2 text-end font-medium">Stores</th>
              <th className="py-2 text-end font-medium">Orders</th>
              <th className="py-2 text-end font-medium">GMV ({currency})</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map(({ r, stores: n, orders, gmv }) => (
              <tr key={r.id} className="border-b last:border-0 hover:bg-surface">
                <td className="py-2.5 font-medium">{r.name}</td>
                <td className="py-2.5 text-muted-foreground">{r.cities.map((x) => x.name).join(", ")}</td>
                <td className="py-2.5 text-end font-mono">{n}</td>
                <td className="py-2.5 text-end font-mono">{orders.toLocaleString()}</td>
                <td className="py-2.5 text-end font-mono">{formatMoney(gmv, currency, { compact: true })}</td>
                <td className="py-2.5 text-end">
                  <button className="text-xs text-primary hover:underline" onClick={() => a.setScope({ regionId: r.id })}>
                    Open <ArrowRight className="inline size-3" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function ModuleMix() {
  const a = useAdmin();
  const { stores, currency } = useScoped();
  const total = stores.reduce((x, s) => x + s.gmvAED, 0) || 1;
  const rows = MODULES.map((m) => {
    const ms = stores.filter((s) => s.module === m.id);
    return { m, share: ms.reduce((x, s) => x + s.gmvAED, 0) / total, sum: summarize(ms, currency, a.rates) };
  }).filter((r) => r.sum.stores > 0);
  return (
    <section className="panel p-5">
      <SectionTitle>ERP engine mix</SectionTitle>
      <div className="space-y-3">
        {rows.map(({ m, share, sum }) => (
          <Link key={m.id} to="/workspace/$moduleId" params={{ moduleId: m.id }} onClick={() => a.setScope({ module: m.id })} className="block">
            <div className="flex items-center gap-2 text-sm">
              <ModuleBadge m={m} size="sm" />
              <span className="flex-1 truncate">{m.name}</span>
              <span className="font-mono text-xs text-muted-foreground">{formatMoney(sum.gmv, currency, { compact: true })}</span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-gradient-jade" style={{ width: `${Math.max(3, share * 100)}%` }} />
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
