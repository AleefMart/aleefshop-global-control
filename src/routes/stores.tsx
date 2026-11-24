import { createFileRoute } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useState } from "react";

import { StoreTable } from "@/components/admin/StoreTable";
import { Kpi, PageHeader } from "@/components/admin/ui";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { formatMoney } from "@/lib/admin/currency";
import { useScoped } from "@/lib/admin/use-scoped";

export const Route = createFileRoute("/stores")({
  head: () => ({
    meta: [
      { title: "Stores & sellers — AleefShop Orbit" },
      { name: "description", content: "Every store and seller in the selected country, area, zone and ERP module." },
      { property: "og:title", content: "Stores & sellers — AleefShop Orbit" },
      { property: "og:description", content: "Every store and seller in the selected country, area, zone and ERP module." },
    ],
  }),
  component: StoresPage,
});

function StoresPage() {
  const { stores, summary, currency } = useScoped();
  const [q, setQ] = useState("");
  const [kind, setKind] = useState("all");
  const [status, setStatus] = useState("all");
  const list = stores.filter(
    (s) =>
      (kind === "all" || s.kind === kind) &&
      (status === "all" || s.status === status) &&
      (!q || `${s.name} ${s.cityName} ${s.areaName} ${s.module}`.toLowerCase().includes(q.toLowerCase())),
  );
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Multi-vendor network" title="Stores & sellers" desc="Narrow with the scope filters above, then search by name, area or module." />
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Kpi label="In scope" value={summary.stores} />
        <Kpi label="Active" value={summary.active} />
        <Kpi label="Marketplace sellers" value={summary.sellers} />
        <Kpi label="GMV" value={formatMoney(summary.gmv, currency, { compact: true })} hint={currency} />
      </div>
      <section className="panel p-5">
        <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search stores, areas, modules…" className="bg-surface ps-9" />
          </div>
          <ToggleGroup type="single" value={kind} onValueChange={(v) => v && setKind(v)} className="rounded-md border bg-surface p-0.5">
            {["all", "store", "seller"].map((k) => <ToggleGroupItem key={k} value={k} className="h-7 px-3 text-xs capitalize">{k}</ToggleGroupItem>)}
          </ToggleGroup>
          <ToggleGroup type="single" value={status} onValueChange={(v) => v && setStatus(v)} className="rounded-md border bg-surface p-0.5">
            {["all", "active", "pending", "suspended"].map((k) => <ToggleGroupItem key={k} value={k} className="h-7 px-3 text-xs capitalize">{k}</ToggleGroupItem>)}
          </ToggleGroup>
        </div>
        <StoreTable stores={list.slice(0, 60)} currency={currency} />
        {list.length > 60 && <div className="mt-3 text-center text-xs text-muted-foreground">Showing 60 of {list.length}. Narrow the scope to see more.</div>}
      </section>
    </div>
  );
}
