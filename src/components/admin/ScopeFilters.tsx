import { Globe2, LocateFixed, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { CURRENCIES } from "@/lib/admin/currency";
import { COUNTRIES, getCountry } from "@/lib/admin/geo";
import { MODULES, type ModuleId } from "@/lib/admin/modules";
import { STORES } from "@/lib/admin/network";
import { displayCurrency, scopeDepth } from "@/lib/admin/scope";
import { useAdmin } from "@/lib/admin/store";
import { cn } from "@/lib/utils";

const ALL = "__all";

function Pick({
  label, value, onChange, options, disabled, className,
}: {
  label: string;
  value: string | null;
  onChange: (v: string | null) => void;
  options: { value: string; label: string }[];
  disabled?: boolean;
  className?: string;
}) {
  return (
    <label className={cn("flex min-w-0 flex-col gap-1", className)}>
      <span className="eyebrow !text-[0.6rem]">{label}</span>
      <Select value={value ?? ALL} onValueChange={(v) => onChange(v === ALL ? null : v)} disabled={!!disabled}>
        <SelectTrigger className="h-8 w-full bg-surface text-xs">
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="max-h-80">
          <SelectItem value={ALL}>All</SelectItem>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </label>
  );
}

export function ScopeFilters() {
  const a = useAdmin();
  const { scope, setScope, t } = a;
  const country = getCountry(scope.country);
  const region = country?.regions.find((r) => r.id === scope.regionId);
  const city = region?.cities.find((c) => c.id === scope.cityId);
  const cityOptions = region ? region.cities : (country?.regions.flatMap((r) => r.cities) ?? []);
  const areaOptions = city ? city.areas : [];
  const storeOptions = STORES.filter(
    (s) =>
      (!scope.country || s.country === scope.country) &&
      (!scope.regionId || s.regionId === scope.regionId) &&
      (!scope.cityId || s.cityId === scope.cityId) &&
      (!scope.areaId || s.areaId === scope.areaId) &&
      (!scope.module || s.module === scope.module),
  ).slice(0, 80);
  const zoneOptions = a.zones.filter((z) => !scope.country || z.country === scope.country);
  const moduleOptions = MODULES.filter((m) => !country || (a.matrix[country.code] ?? []).includes(m.id));

  const detect = () => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const found = COUNTRIES.find((c) => c.timezones.includes(tz));
    a.update((d) => ({ ...d, location: found?.code ?? "AE" }), `Location detected: ${found?.name ?? "fallback UAE"} (${tz})`);
  };

  return (
    <div className="border-b bg-sidebar/60 px-4 py-3 backdrop-blur md:px-6">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-10">
        <Pick
          label="Country"
          value={scope.country}
          onChange={(v) => setScope({ country: v })}
          options={COUNTRIES.map((c) => ({ value: c.code, label: `${c.flag} ${c.name}` }))}
        />
        <label className="flex min-w-0 flex-col gap-1">
          <span className="eyebrow !text-[0.6rem]">Currency</span>
          <Select value={scope.currency} onValueChange={(v) => setScope({ currency: v })}>
            <SelectTrigger className="h-8 w-full bg-surface text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="max-h-80">
              <SelectItem value="AUTO">Auto · {displayCurrency({ ...scope, currency: "AUTO" })}</SelectItem>
              {CURRENCIES.filter((c) => a.activeCurrencies.includes(c.code)).map((c) => (
                <SelectItem key={c.code} value={c.code}>
                  {c.symbol} {c.code}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
        <Pick
          label={country ? `${country.level1}` : t("region")}
          value={scope.regionId}
          onChange={(v) => setScope({ regionId: v })}
          options={(country?.regions ?? []).map((r) => ({ value: r.id, label: r.name }))}
          disabled={!country}
        />
        <Pick
          label={country ? `${country.level2}` : t("city")}
          value={scope.cityId}
          onChange={(v) => {
            const reg = country?.regions.find((r) => r.cities.some((c) => c.id === v));
            setScope(reg && reg.id !== scope.regionId ? { regionId: reg.id, cityId: v } : { cityId: v });
          }}
          options={cityOptions.map((c) => ({ value: c.id, label: c.name }))}
          disabled={!country}
        />
        <Pick
          label="Area"
          value={scope.areaId}
          onChange={(v) => setScope({ areaId: v })}
          options={areaOptions.map((x) => ({ value: x.id, label: x.name }))}
          disabled={!city}
        />
        <Pick
          label={t("store")}
          value={scope.storeId}
          onChange={(v) => setScope({ storeId: v })}
          options={storeOptions.map((s) => ({ value: s.id, label: `${s.name}${s.kind === "seller" ? " · seller" : ""}` }))}
        />
        <Pick
          label={t("zone")}
          value={scope.zoneId}
          onChange={(v) => setScope({ zoneId: v })}
          options={zoneOptions.map((z) => ({ value: z.id, label: `${getCountry(z.country)?.flag ?? ""} ${z.name}` }))}
        />
        <label className="flex min-w-0 flex-col gap-1">
          <span className="eyebrow !text-[0.6rem]">{t("nearby")}</span>
          <div className="flex h-8 items-center gap-2 rounded-md border bg-surface px-2 text-xs">
            <Switch
              checked={scope.nearby}
              disabled={!scope.zoneId}
              onCheckedChange={(v) => setScope({ nearby: v })}
              aria-label="Include nearby zones"
            />
            <span className="text-muted-foreground">{scope.nearby ? "Included" : "Off"}</span>
          </div>
        </label>
        <Pick
          label="Business module"
          value={scope.module}
          onChange={(v) => setScope({ module: v as ModuleId | null })}
          options={moduleOptions.map((m) => ({ value: m.id, label: m.name }))}
        />
        <div className="flex items-end gap-1.5">
          <Button
            variant="soft"
            size="sm"
            className="h-8 flex-1"
            onClick={() => setScope({ country: null, module: null, storeId: null, zoneId: null })}
            title="Back to Global"
          >
            <Globe2 /> {t("global")}
          </Button>
          <Button variant="ghost" size="icon" className="size-8" onClick={detect} title={t("detect")}>
            <LocateFixed />
          </Button>
        </div>
      </div>
      <ResolvedScope />
    </div>
  );
}

function ResolvedScope() {
  const a = useAdmin();
  const s = a.scope;
  const c = getCountry(s.country);
  const region = c?.regions.find((r) => r.id === s.regionId);
  const city = region?.cities.find((x) => x.id === s.cityId) ?? c?.regions.flatMap((r) => r.cities).find((x) => x.id === s.cityId);
  const area = city?.areas.find((x) => x.id === s.areaId);
  const store = STORES.find((x) => x.id === s.storeId);
  const zone = a.zones.find((z) => z.id === s.zoneId);
  const loc = getCountry(a.location);
  const chips: [string, string][] = [
    ["tenant", c ? `AS-${c.code}` : "AS-GLOBAL"],
    ["country", c?.code ?? "ALL"],
    ["currency", displayCurrency(s)],
    ["module", s.module ?? "all"],
    ["depth", scopeDepth(s)],
    ["locale", a.lang],
  ];
  if (region) chips.push([c!.level1.toLowerCase(), region.name]);
  if (city) chips.push([c!.level2.toLowerCase(), city.name]);
  if (area) chips.push(["area", area.name]);
  if (store) chips.push(["store", store.name]);
  if (zone) chips.push(["zone", zone.name + (s.nearby ? " +nearby" : "")]);
  if (loc) chips.push(["📍 location", `${loc.name} · ${loc.currency}`]);
  return (
    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
      <span className="eyebrow mr-1">{a.t("scope")}</span>
      {chips.map(([k, v]) => (
        <span key={k} className="chip">
          {k} <b>{v}</b>
        </span>
      ))}
      <button className="chip hover:text-foreground" onClick={() => a.setScope({ country: null, module: null, storeId: null, zoneId: null, currency: "AUTO" })}>
        <RotateCcw className="size-3" /> reset
      </button>
    </div>
  );
}
