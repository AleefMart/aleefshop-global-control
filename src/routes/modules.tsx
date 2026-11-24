import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Plus, Tags, Trash2, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import { ModuleBadge, PageHeader, SectionTitle } from "@/components/admin/ui";
import { Switch } from "@/components/ui/switch";
import { formatMoney } from "@/lib/admin/currency";
import { COUNTRIES } from "@/lib/admin/geo";
import { summarize } from "@/lib/admin/metrics";
import { allGroups, BUILTIN_MODULE_IDS, buildCustomModule, cleanCategories, MODULES } from "@/lib/admin/modules";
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
        actions={<CreateModule />}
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
              <div className="mt-2 text-xs text-muted-foreground"><Tags className="me-1 inline size-3.5" />{m.categories.length} store categories{m.custom ? " · custom" : ""}</div>
              <div className="mt-4 flex items-center justify-between border-t pt-3 text-sm">
                <span className="font-mono">{formatMoney(sum.gmv, currency, { compact: true })} · {sum.stores} stores</span>
                <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary" />
              </div>
            </Link>
          );
        })}
      </div>

      <StoreCategories />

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

function CreateModule() {
  const a = useAdmin();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [tagline, setTagline] = useState("");
  const [tpl, setTpl] = useState<string>("none");
  const [cats, setCats] = useState("");
  const [countries, setCountries] = useState<string[]>(a.scope.country ? [a.scope.country] : ["BD"]);
  const submit = () => {
    if (!name.trim()) { toast.error("Module name is required"); return; }
    const m = buildCustomModule(
      { name, tagline, templateId: tpl === "none" ? null : tpl, categories: cats.split(",") },
      MODULES.map((x) => x.id),
    );
    a.update((d) => {
      const matrix = { ...d.matrix };
      for (const c of countries) matrix[c] = [...new Set([...(matrix[c] ?? []), m.id])];
      return { ...d, customModules: [...d.customModules, m], matrix };
    }, `Business module "${m.name}" created`);
    toast.success(`${m.name} created`);
    setOpen(false); setName(""); setTagline(""); setCats("");
  };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button variant="jade"><Plus className="size-4" /> New business module</Button></DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader><DialogTitle>New business module (ERP engine)</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <Input placeholder="Module name, e.g. Flower & Gift ERP" value={name} onChange={(e) => setName(e.target.value)} aria-label="Module name" />
          <Input placeholder="Short tagline" value={tagline} onChange={(e) => setTagline(e.target.value)} aria-label="Tagline" />
          <div>
            <div className="mb-1 text-xs text-muted-foreground">Copy features from engine (ERP core from the Store ERP is always included)</div>
            <Select value={tpl} onValueChange={setTpl}>
              <SelectTrigger aria-label="Template engine"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Blank — ERP core only</SelectItem>
                {MODULES.filter((m) => !m.custom).map((m) => <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <Input placeholder="Store categories, comma separated" value={cats} onChange={(e) => setCats(e.target.value)} aria-label="Store categories" />
          <div>
            <div className="mb-1 text-xs text-muted-foreground">Switch on in countries</div>
            <div className="grid grid-cols-2 gap-1.5">
              {COUNTRIES.map((c) => (
                <label key={c.code} className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={countries.includes(c.code)}
                    onCheckedChange={(v) => setCountries((l) => (v ? [...l, c.code] : l.filter((x) => x !== c.code)))}
                  />
                  {c.flag} {c.name}
                </label>
              ))}
            </div>
          </div>
        </div>
        <DialogFooter><Button variant="jade" onClick={submit}>Create module</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function StoreCategories() {
  const a = useAdmin();
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const add = (id: string) => {
    const list = cleanCategories((drafts[id] ?? "").split(","));
    if (!list.length) return;
    a.update((d) => ({ ...d, moduleCategories: { ...d.moduleCategories, [id]: [...(d.moduleCategories[id] ?? []), ...list] } }), `Store category added to ${id}`);
    setDrafts((x) => ({ ...x, [id]: "" }));
    toast.success(`Added ${list.join(", ")}`);
  };
  const removeExtra = (id: string, c: string) =>
    a.update((d) => ({ ...d, moduleCategories: { ...d.moduleCategories, [id]: (d.moduleCategories[id] ?? []).filter((x) => x !== c) } }), `Store category ${c} removed`);
  const removeModule = (id: string) =>
    a.update((d) => ({
      ...d,
      customModules: d.customModules.filter((m) => m.id !== id),
      matrix: Object.fromEntries(Object.entries(d.matrix).map(([k, v]) => [k, v.filter((x) => x !== id)])),
      scope: d.scope.module === id ? { ...d.scope, module: null } : d.scope,
    }), `Business module ${id} deleted`);
  return (
    <section className="panel p-5">
      <SectionTitle right={<span className="chip">module → store category</span>}>Store categories</SectionTitle>
      <div className="divide-y">
        {MODULES.map((m) => {
          const extra = a.moduleCategories[m.id] ?? [];
          return (
            <div key={m.id} className="flex flex-col gap-2 py-3 lg:flex-row lg:items-center">
              <div className="flex w-64 shrink-0 items-center gap-2">
                <ModuleBadge m={m} size="sm" />
                <span className="truncate text-sm font-medium">{m.name}</span>
              </div>
              <div className="flex flex-1 flex-wrap gap-1">
                {m.categories.map((c) => (
                  <span key={c} className="chip">
                    {c}
                    {extra.includes(c) && (
                      <button aria-label={`Remove ${c}`} onClick={() => removeExtra(m.id, c)}><X className="size-3" /></button>
                    )}
                  </span>
                ))}
              </div>
              <div className="flex shrink-0 gap-1.5">
                <Input
                  className="h-8 w-48"
                  placeholder="New category"
                  aria-label={`New category for ${m.name}`}
                  value={drafts[m.id] ?? ""}
                  onChange={(e) => setDrafts((x) => ({ ...x, [m.id]: e.target.value }))}
                  onKeyDown={(e) => e.key === "Enter" && add(m.id)}
                />
                <Button size="sm" variant="soft" onClick={() => add(m.id)} aria-label={`Add category to ${m.name}`}><Plus className="size-4" /></Button>
                {!BUILTIN_MODULE_IDS.includes(m.id) && (
                  <Button size="sm" variant="ghost" onClick={() => removeModule(m.id)} aria-label={`Delete ${m.name}`}><Trash2 className="size-4" /></Button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
