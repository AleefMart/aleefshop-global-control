import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

import { ModuleBadge, PageHeader, SectionTitle } from "@/components/admin/ui";
import { Switch } from "@/components/ui/switch";
import { formatMoney } from "@/lib/admin/currency";
import { COUNTRIES } from "@/lib/admin/geo";
import { summarize } from "@/lib/admin/metrics";
import { allGroups, MODULES } from "@/lib/admin/modules";
import { STORES } from "@/lib/admin/network";
import { useAdmin } from "@/lib/admin/store";
import { useScoped } from "@/lib/admin/use-scoped";

export const Route = createFileRoute("/modules")({
  head: () => ({
    meta: [
      { title: "Business modules — AleefShop Orbit" },
      { name: "description", content: "Grocery, Pharmacy, Restaurant, B2B and more ERP engines, switched on per country." },
      { property: "og:title", content: "Business modules — AleefShop Orbit" },
      { property: "og:description", content: "Grocery, Pharmacy, Restaurant, B2B and more ERP engines, switched on per country." },
    ],
  }),
  component: ModulesPage,
});

function ModulesPage() {
  const a = useAdmin();
  const { currency } = useScoped();
  const countries = a.scope.country ? COUNTRIES.filter((c) => c.code === a.scope.country) : COUNTRIES;

  const toggle = (country: string, m: string, v: boolean) =>
    a.update(
      (d) => {
        const cur = d.matrix[country] ?? [];
        const next = v ? [...new Set([...cur, m])] : cur.filter((x) => x !== m);
        return { ...d, matrix: { ...d.matrix, [country]: next as typeof cur } };
      },
      `${m} ${v ? "enabled" : "disabled"} in ${country}`,
    );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="ERP engine registry"
        title="Business modules"
        desc="Each engine opens its own workspace with its own capability groups. Switch an engine off for a country and it disappears from that country's sidebar, reports and stores."
      />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {MODULES.map((m) => {
          const ms = STORES.filter((s) => s.module === m.id && (!a.scope.country || s.country === a.scope.country));
          const sum = summarize(ms, currency, a.rates);
          const live = COUNTRIES.filter((c) => (a.matrix[c.code] ?? []).includes(m.id)).length;
          const features = allGroups(m).reduce((n, g) => n + g.features.length, 0);
          return (
            <Link
              key={m.id}
              to="/workspace/$moduleId"
              params={{ moduleId: m.id }}
              onClick={() => a.setScope({ module: m.id })}
              className="panel group flex flex-col p-5 transition-colors hover:border-primary/40 animate-rise"
            >
              <div className="flex items-center gap-3">
                <ModuleBadge m={m} size="lg" />
                <div className="min-w-0">
                  <div className="truncate font-display text-lg font-bold">{m.name}</div>
                  <div className="text-xs text-muted-foreground">{live}/{COUNTRIES.length} countries · {features} features</div>
                </div>
              </div>
              <p className="mt-3 flex-1 text-sm text-muted-foreground">{m.tagline}</p>
              <div className="mt-4 flex flex-wrap gap-1">
                {m.groups.map((g) => <span key={g.id} className="chip">{g.name}</span>)}
              </div>
              <div className="mt-4 flex items-center justify-between border-t pt-3 text-sm">
                <span className="font-mono">{formatMoney(sum.gmv, currency, { compact: true })} · {sum.stores} stores</span>
                <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary" />
              </div>
            </Link>
          );
        })}
      </div>

      <section className="panel p-5">
        <SectionTitle right={<span className="chip">country × engine</span>}>Deployment matrix</SectionTitle>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-sm">
            <thead>
              <tr className="border-b text-xs text-muted-foreground">
                <th className="py-2 text-start font-medium">Market</th>
                {MODULES.map((m) => (
                  <th key={m.id} className="py-2 text-center font-medium">
                    <div className="flex flex-col items-center gap-1"><ModuleBadge m={m} size="sm" />{m.short}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {countries.map((c) => (
                <tr key={c.code} className="border-b last:border-0">
                  <td className="py-2.5 font-medium">{c.flag} {c.name}</td>
                  {MODULES.map((m) => (
                    <td key={m.id} className="py-2.5 text-center">
                      <Switch
                        checked={(a.matrix[c.code] ?? []).includes(m.id)}
                        onCheckedChange={(v) => toggle(c.code, m.id, v)}
                        aria-label={`${m.name} in ${c.name}`}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
