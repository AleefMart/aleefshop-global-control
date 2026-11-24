import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ChevronLeft, Lock, Save } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { FeatureSwitch } from "@/components/admin/FeatureSwitch";
import { StoreTable } from "@/components/admin/StoreTable";
import { Kpi, ModuleBadge, PageHeader, SectionTitle } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { getCountry } from "@/lib/admin/geo";
import { findFeature, getModule, type ModuleId } from "@/lib/admin/modules";
import { hash } from "@/lib/admin/network";
import { isFeatureOn, useAdmin } from "@/lib/admin/store";
import { useScoped } from "@/lib/admin/use-scoped";

export const Route = createFileRoute("/workspace/$moduleId/$featureId")({
  loader: ({ params }) => {
    const m = getModule(params.moduleId);
    const f = m && findFeature(m, params.featureId);
    if (!m || !f) throw notFound();
    return { module: m.name, feature: f.feature.name, desc: f.feature.desc };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.feature ?? "Feature"} · ${loaderData?.module ?? ""} — AleefShop Orbit` },
      { name: "description", content: loaderData?.desc ?? "ERP feature workspace" },
      { property: "og:title", content: `${loaderData?.feature ?? "Feature"} · ${loaderData?.module ?? ""} — AleefShop Orbit` },
      { property: "og:description", content: loaderData?.desc ?? "ERP feature workspace" },
    ],
  }),
  component: FeatureWorkspace,
});

function FeatureWorkspace() {
  const { moduleId, featureId } = Route.useParams();
  const a = useAdmin();
  const m = getModule(moduleId)!;
  const found = findFeature(m, featureId)!;
  useEffect(() => {
    if (a.hydrated && a.scope.module !== m.id) a.setScope({ module: m.id as ModuleId });
  }, [a.hydrated, m.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const { stores } = useScoped();
  const { currency } = useScoped();
  const country = getCountry(a.scope.country);
  const on = isFeatureOn(a.features, a.scope.country, m.id, featureId);
  const list = stores.filter((s) => s.module === m.id);
  const adopting = list.filter((s) => hash(s.id + featureId) % 10 < 7);
  const [editable, setEditable] = useState(true);
  const [approval, setApproval] = useState(hash(featureId) % 2 === 0);
  const [limit, setLimit] = useState(String(10 + (hash(featureId) % 90)));
  const [note, setNote] = useState("");

  return (
    <div className="space-y-6">
      <Link to="/workspace/$moduleId" params={{ moduleId: m.id }} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ChevronLeft className="size-4" /> {m.name} workspace
      </Link>
      <PageHeader
        eyebrow={`${m.short} · ${found.group.name} · ${country ? country.name : "Global"}`}
        title={<span className="flex items-center gap-3"><ModuleBadge m={m} size="lg" /> {found.feature.name}</span>}
        desc={found.feature.desc}
        actions={
          <div className="flex items-center gap-2 rounded-lg border bg-surface px-3 py-2 text-sm">
            <span>{on ? "Enabled" : "Disabled"} for {country ? country.name : "all countries"}</span>
            <FeatureSwitch module={m.id} feature={featureId} label={found.feature.name} />
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Kpi label="Stores using it" value={`${adopting.length}/${list.length}`} hint="in the selected scope" />
        <Kpi label="Events · 30 days" value={adopting.reduce((n, s) => n + (hash(s.id + featureId + "e") % 400), 0).toLocaleString()} />
        <Kpi label="Rule source" value={country ? (a.features[`${country.code}:${m.id}:${featureId}`] !== undefined ? "Country" : "Global") : "Global"} hint="country switch wins over global" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <section className="panel space-y-4 p-5">
          <SectionTitle>Feature rules</SectionTitle>
          <div className="flex items-center justify-between gap-3 rounded-lg border bg-surface p-3">
            <div>
              <div className="text-sm font-medium">Editable by country & store admins</div>
              <div className="text-xs text-muted-foreground">Off locks the value set here</div>
            </div>
            <Switch checked={editable} onCheckedChange={setEditable} aria-label="Editable" />
          </div>
          <div className="flex items-center justify-between gap-3 rounded-lg border bg-surface p-3">
            <div>
              <div className="text-sm font-medium">Requires approval</div>
              <div className="text-xs text-muted-foreground">Changes go to the approval queue</div>
            </div>
            <Switch checked={approval} onCheckedChange={setApproval} aria-label="Requires approval" />
          </div>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Daily limit per store</span>
            <Input value={limit} onChange={(e) => setLimit(e.target.value)} inputMode="numeric" />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Country note</span>
            <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder={`Local rule for ${country?.name ?? "all markets"}…`} />
          </label>
          {!editable && <div className="flex items-center gap-2 text-xs text-warning"><Lock className="size-3.5" /> Locked for lower scopes</div>}
          <Button
            variant="hero"
            className="w-full"
            onClick={() => {
              a.update((d) => d, `Saved ${found.feature.name} rules (${m.short}, ${country?.code ?? "GLOBAL"})`);
              toast.success(`${found.feature.name} rules saved for ${country?.name ?? "Global"}`);
            }}
          >
            <Save /> {a.t("save")}
          </Button>
        </section>
        <section className="panel p-5">
          <SectionTitle right={<span className="chip">{currency}</span>}>Stores in this scope</SectionTitle>
          <StoreTable stores={list.slice(0, 10)} currency={currency} />
        </section>
      </div>
    </div>
  );
}
