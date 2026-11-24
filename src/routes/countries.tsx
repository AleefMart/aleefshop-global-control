import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, MapPin } from "lucide-react";

import { ModuleBadge, PageHeader, SectionTitle, StatusPill } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatMoney } from "@/lib/admin/currency";
import { COUNTRIES, getCountry, type CountryStatus } from "@/lib/admin/geo";
import { LANGUAGES } from "@/lib/admin/i18n";
import { summarize } from "@/lib/admin/metrics";
import { MODULES } from "@/lib/admin/modules";
import { STORES } from "@/lib/admin/network";
import { displayCurrency } from "@/lib/admin/scope";
import { useAdmin } from "@/lib/admin/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/countries")({
  head: () => ({
    meta: [
      { title: "Country businesses — AleefShop Orbit" },
      { name: "description", content: "Every AleefShop market with its currency, languages, admin levels and enabled ERP engines." },
      { property: "og:title", content: "Country businesses — AleefShop Orbit" },
      { property: "og:description", content: "Every AleefShop market with its currency, languages, admin levels and enabled ERP engines." },
    ],
  }),
  component: CountriesPage,
});

function CountriesPage() {
  const a = useAdmin();
  const currency = displayCurrency(a.scope);
  const sel = getCountry(a.scope.country);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Market master"
        title="Country businesses"
        desc="Pick a market to open its own workspace: local currency, languages, divisions, zones, stores and only the ERP engines switched on there."
      />

      {sel && (
        <section className="panel p-5 animate-rise">
          <SectionTitle right={<Button variant="soft" size="sm" asChild><Link to="/settings" search={{ tab: "common" }}>Country settings</Link></Button>}>
            {sel.flag} {sel.name} hierarchy · {sel.level1} → {sel.level2} → Area
          </SectionTitle>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            {sel.regions.map((r) => (
              <div key={r.id} className={cn("rounded-lg border bg-surface p-3", a.scope.regionId === r.id && "border-primary/50")}>
                <button className="flex w-full items-center justify-between text-start font-semibold" onClick={() => a.setScope({ regionId: r.id })}>
                  {r.name} <span className="chip">{sel.level1}</span>
                </button>
                <ul className="mt-2 space-y-1.5">
                  {r.cities.map((c) => (
                    <li key={c.id}>
                      <button className="flex items-center gap-1 text-sm hover:text-primary" onClick={() => { a.setScope({ regionId: r.id }); a.setScope({ cityId: c.id }); }}>
                        <ChevronRight className="size-3.5" /> {c.name}
                      </button>
                      <div className="ms-5 mt-1 flex flex-wrap gap-1">
                        {c.areas.map((ar) => (
                          <button
                            key={ar.id}
                            className={cn("chip hover:text-foreground", a.scope.areaId === ar.id && "!border-primary !text-primary")}
                            onClick={() => { a.setScope({ regionId: r.id }); a.setScope({ cityId: c.id }); a.setScope({ areaId: ar.id }); }}
                          >
                            <MapPin className="size-3" /> {ar.name}
                          </button>
                        ))}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="panel overflow-x-auto">
        <table className="w-full min-w-[980px] text-sm">
          <thead className="text-xs text-muted-foreground">
            <tr className="border-b">
              {["Market", "Status", "Currency", "Languages", "Admin levels", "ERP engines", "Stores", `GMV (${currency})`, ""].map((h) => (
                <th key={h} className="px-4 py-3 text-start font-medium">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {COUNTRIES.map((c) => {
              const status = a.countryStatus[c.code] ?? c.status;
              const sum = summarize(STORES.filter((s) => s.country === c.code), currency, a.rates);
              const on = a.matrix[c.code] ?? [];
              return (
                <tr key={c.code} className={cn("border-b last:border-0 hover:bg-surface", a.scope.country === c.code && "bg-primary/5")}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <span className="text-xl">{c.flag}</span>
                      <div>
                        <div className="font-semibold">{c.name}</div>
                        <div className="font-mono text-[0.65rem] text-muted-foreground">{c.code} · {c.region} · {c.timezones[0]}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Select
                      value={status}
                      onValueChange={(v) => a.update((d) => ({ ...d, countryStatus: { ...d.countryStatus, [c.code]: v as CountryStatus } }), `${c.name} status → ${v}`)}
                    >
                      <SelectTrigger className="h-8 w-28 bg-surface text-xs"><SelectValue><StatusPill status={status} /></SelectValue></SelectTrigger>
                      <SelectContent>
                        {(["live", "pilot", "paused"] as const).map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </td>
                  <td className="px-4 py-3 font-mono">{c.currency}</td>
                  <td className="px-4 py-3">{c.languages.map((l) => LANGUAGES.find((x) => x.code === l)?.native ?? l).join(", ")}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {c.regions.length} {c.level1.toLowerCase()} · {c.regions.reduce((n, r) => n + r.cities.length, 0)} {c.level2.toLowerCase()}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1">{MODULES.map((m) => <ModuleBadge key={m.id} m={m} size="sm" off={!on.includes(m.id)} />)}</div>
                  </td>
                  <td className="px-4 py-3 font-mono">{sum.stores}</td>
                  <td className="px-4 py-3 font-mono">{formatMoney(sum.gmv, currency, { compact: true })}</td>
                  <td className="px-4 py-3 text-end">
                    <Button size="sm" variant={a.scope.country === c.code ? "jade" : "soft"} onClick={() => a.setScope({ country: c.code })}>
                      {a.scope.country === c.code ? "Selected" : "Open"}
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
