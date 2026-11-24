import { createFileRoute } from "@tanstack/react-router";
import { MapPinned, Plus, Radar } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { ModuleBadge, PageHeader, StatusPill } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { formatMoney } from "@/lib/admin/currency";
import { COUNTRIES, getCountry } from "@/lib/admin/geo";
import { getModule } from "@/lib/admin/modules";
import { nearbyZones, STORES } from "@/lib/admin/network";
import { useAdmin } from "@/lib/admin/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/zones")({
  head: () => ({
    meta: [
      { title: "Business zones — AleefShop Orbit" },
      { name: "description", content: "Create delivery and business zones per country, with nearby zones and local delivery charges." },
      { property: "og:title", content: "Business zones — AleefShop Orbit" },
      { property: "og:description", content: "Create delivery and business zones per country, with nearby zones and local delivery charges." },
    ],
  }),
  component: ZonesPage,
});

function ZonesPage() {
  const a = useAdmin();
  const zones = a.zones.filter((z) => !a.scope.country || z.country === a.scope.country);
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Multi delivery zone"
        title="Business zones"
        desc="Select a zone to filter the whole panel to it. Turn on Nearby zones in the scope bar to include its neighbours."
        actions={<CreateZone />}
      />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {zones.map((z) => {
          const c = getCountry(z.country)!;
          const stores = STORES.filter((s) => z.cityIds.includes(s.cityId)).length;
          const near = nearbyZones(z, a.zones);
          const selected = a.scope.zoneId === z.id;
          return (
            <div key={z.id} className={cn("panel p-5 animate-rise", selected && "border-primary/60 shadow-glow")}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 font-semibold"><MapPinned className="size-4 text-primary" /> {z.name}</div>
                  <div className="mt-0.5 text-xs text-muted-foreground">{c.flag} {c.name} · {z.cityIds.length} {c.level2.toLowerCase()}s · {stores} stores</div>
                </div>
                <Switch
                  checked={z.active}
                  aria-label={`${z.name} active`}
                  onCheckedChange={(v) => a.update((d) => ({ ...d, zones: d.zones.map((x) => (x.id === z.id ? { ...x, active: v } : x)) }), `${z.name} ${v ? "activated" : "paused"}`)}
                />
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <StatusPill status={z.active ? "active" : "paused"} />
                <span className="chip">delivery <b>{z.chargeType === "flat" ? formatMoney(z.deliveryCharge, c.currency) : `${z.deliveryCharge}%`}</b></span>
                <span className="chip">COD <b>{z.cod ? "on" : "off"}</b></span>
                <span className="chip">digital <b>{z.digital ? "on" : "off"}</b></span>
              </div>
              <div className="mt-3 flex flex-wrap gap-1">{z.modules.map((m) => <ModuleBadge key={m} m={getModule(m)!} size="sm" />)}</div>
              <div className="mt-3 text-xs text-muted-foreground">
                <Radar className="me-1 inline size-3.5" /> Nearby: {near.map((n) => n.name).join(", ") || "none"}
              </div>
              <div className="mt-4 flex gap-2">
                <Button size="sm" variant={selected ? "jade" : "soft"} onClick={() => { a.setScope({ country: z.country }); a.setScope({ zoneId: selected ? null : z.id }); }}>
                  {selected ? "Selected" : "Select zone"}
                </Button>
                {selected && (
                  <Button size="sm" variant="ghost" onClick={() => a.setScope({ nearby: !a.scope.nearby })}>
                    {a.scope.nearby ? "Exclude nearby" : "Include nearby"}
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function CreateZone() {
  const a = useAdmin();
  const [open, setOpen] = useState(false);
  const [country, setCountry] = useState(a.scope.country ?? "BD");
  const c = getCountry(country)!;
  const [name, setName] = useState("");
  const [cities, setCities] = useState<string[]>([]);
  const [charge, setCharge] = useState("60");
  const [cod, setCod] = useState(true);
  const allCities = c.regions.flatMap((r) => r.cities.map((ci) => ({ ...ci, region: r })));
  const submit = () => {
    if (!name.trim() || !cities.length) {
      toast.error("Add a zone name and at least one city");
      return;
    }
    const regionId = allCities.find((x) => x.id === cities[0])?.region.id;
    const id = `z-custom-${Date.now()}`;
    a.update(
      (d) => ({
        ...d,
        zones: [...d.zones, {
          id, name: name.trim(), country, cityIds: cities, deliveryCharge: Number(charge) || 0, chargeType: "flat",
          cod, digital: true, active: true, modules: d.matrix[country] ?? [], ...(regionId ? { regionId } : {}),
        }],
      }),
      `Zone ${name.trim()} created in ${country}`,
    );
    toast.success(`${name.trim()} created`);
    setOpen(false);
    setName("");
    setCities([]);
  };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button variant="hero"><Plus /> Create zone</Button></DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>Create business zone</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Country</span>
            <Select value={country} onValueChange={(v) => { setCountry(v); setCities([]); }}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{COUNTRIES.map((x) => <SelectItem key={x.code} value={x.code}>{x.flag} {x.name}</SelectItem>)}</SelectContent>
            </Select>
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Zone name</span>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Sylhet City Zone" />
          </label>
          <div className="space-y-1.5">
            <span className="text-sm font-medium">{c.level2}s covered</span>
            <div className="grid max-h-44 grid-cols-2 gap-2 overflow-y-auto rounded-md border p-3">
              {allCities.map((ci) => (
                <label key={ci.id} className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={cities.includes(ci.id)}
                    onCheckedChange={(v) => setCities((s) => (v ? [...s, ci.id] : s.filter((x) => x !== ci.id)))}
                  />
                  {ci.name} <span className="text-xs text-muted-foreground">· {ci.region.name}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">Delivery charge ({c.currency})</span>
              <Input value={charge} onChange={(e) => setCharge(e.target.value)} inputMode="decimal" />
            </label>
            <label className="flex items-end gap-2 pb-2 text-sm">
              <Switch checked={cod} onCheckedChange={setCod} /> Cash on delivery
            </label>
          </div>
        </div>
        <DialogFooter><Button variant="hero" onClick={submit}>Create zone</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
