import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { AlertTriangle, ArrowRight } from "lucide-react";
import { useEffect } from "react";

import { FeatureSwitch } from "@/components/admin/FeatureSwitch";
import { StoreTable } from "@/components/admin/StoreTable";
import { Kpi, ModuleBadge, PageHeader, SectionTitle } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/admin/currency";
import { getCountry } from "@/lib/admin/geo";
import { allGroups, getModule, type ModuleId } from "@/lib/admin/modules";
import { isFeatureOn, useAdmin } from "@/lib/admin/store";
import { useScoped } from "@/lib/admin/use-scoped";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/workspace/$moduleId/")({
  loader: ({ params }) => {
    const m = getModule(params.moduleId);
    if (!m) throw notFound();
    return { name: m.name, tagline: m.tagline };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.name ?? "ERP"} workspace — AleefShop Orbit` },
      { name: "description", content: loaderData?.tagline ?? "ERP engine workspace" },
      { property: "og:title", content: `${loaderData?.name ?? "ERP"} workspace — AleefShop Orbit` },
      { property: "og:description", content: loaderData?.tagline ?? "ERP engine workspace" },
    ],
  }),
  component: ModuleWorkspace,
});

function ModuleWorkspace() {
  const { moduleId } = Route.useParams();
  const a = useAdmin();
  const m = getModule(moduleId)!;
  useEffect(() => {
    if (a.hydrated && a.scope.module !== m.id) a.setScope({ module: m.id as ModuleId });
  }, [a.hydrated, m.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const { stores, summary, currency } = useScoped();
  const country = getCountry(a.scope.country);
  const disabledHere = country && !(a.matrix[country.code] ?? []).includes(m.id);
  const list = stores.filter((s) => s.module === m.id);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`${country ? `${country.flag} ${country.name}` : "All countries"} · ERP engine`}
        title={<span className="flex items-center gap-3"><ModuleBadge m={m} size="lg" /> {m.name}</span>}
        desc={m.tagline}
        actions={<Button variant="soft" asChild><Link to="/settings" search={{ tab: "common" }}>Business settings</Link></Button>}
      />

      {disabledHere && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-warning/40 bg-warning/10 p-4 text-sm">
          <AlertTriangle className="size-5 text-warning" />
          <span className="flex-1">{m.name} is switched off in {country.name}. Its stores and features stay hidden until you enable it.</span>
          <Button
            variant="hero"
            size="sm"
            onClick={() => a.update((d) => ({ ...d, matrix: { ...d.matrix, [country.code]: [...(d.matrix[country.code] ?? []), m.id] } }), `${m.id} enabled in ${country.code}`)}
          >
            Enable in {country.name}
          </Button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label={`${m.short} GMV`} value={formatMoney(summary.gmv, currency, { compact: true })} hint={`30 days · ${currency}`} delta={8.7} />
        <Kpi label="Orders" value={summary.orders.toLocaleString()} hint={`AOV ${formatMoney(summary.aov, currency)}`} delta={5.2} />
        <Kpi label="Stores & sellers" value={summary.stores} hint={`${summary.active} active`} />
        <Kpi label="Markets" value={summary.countries} hint="with this engine in scope" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {allGroups(m).map((g) => (
          <section key={g.id} className="panel p-5">
            <SectionTitle right={<span className="chip">{g.features.length} features</span>}>{g.name}</SectionTitle>
            <ul className="divide-y">
              {g.features.map((f) => {
                const on = isFeatureOn(a.features, a.scope.country, m.id, f.id);
                return (
                  <li key={f.id} className={cn("flex items-center gap-3 py-2.5", !on && "opacity-60")}>
                    <div className="min-w-0 flex-1">
                      <Link to="/workspace/$moduleId/$featureId" params={{ moduleId: m.id, featureId: f.id }} className="font-medium hover:text-primary">
                        {f.name}
                      </Link>
                      <div className="truncate text-xs text-muted-foreground">{f.desc}</div>
                    </div>
                    <FeatureSwitch module={m.id} feature={f.id} label={f.name} />
                    <Link to="/workspace/$moduleId/$featureId" params={{ moduleId: m.id, featureId: f.id }} aria-label={`Open ${f.name}`}>
                      <ArrowRight className="size-4 text-muted-foreground hover:text-primary" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>

      <section className="panel p-5">
        <SectionTitle right={<Link to="/stores" className="text-xs text-muted-foreground hover:text-foreground">All stores →</Link>}>
          {m.short} stores in scope
        </SectionTitle>
        <StoreTable stores={list.slice(0, 12)} currency={currency} />
      </section>
    </div>
  );
}
