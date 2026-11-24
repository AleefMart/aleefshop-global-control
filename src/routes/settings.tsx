import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Lock, Send, Undo2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { PageHeader } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { getCountry } from "@/lib/admin/geo";
import { resolveSetting, SETTING_DEFS, type SettingDef, type SettingValue } from "@/lib/admin/settings";
import { useAdmin } from "@/lib/admin/store";
import { cn } from "@/lib/utils";

type Tab = "common" | "rules" | "policy" | "terms";
const TABS: Tab[] = ["common", "rules", "policy", "terms"];

export const Route = createFileRoute("/settings")({
  validateSearch: (s: Record<string, unknown>): { tab: Tab } => ({
    tab: TABS.includes(s["tab"] as Tab) ? (s["tab"] as Tab) : "common",
  }),
  head: () => ({
    meta: [
      { title: "Business settings — AleefShop Orbit" },
      { name: "description", content: "Common settings, country rules, business policy and terms, with Global defaults and country overrides." },
      { property: "og:title", content: "Business settings — AleefShop Orbit" },
      { property: "og:description", content: "Common settings, country rules, business policy and terms, with Global defaults and country overrides." },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const { tab } = Route.useSearch();
  const navigate = useNavigate({ from: "/settings" });
  const a = useAdmin();
  const country = getCountry(a.scope.country);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={country ? `${country.flag} ${country.name} business setting flow` : "Global defaults"}
        title={a.t("settings")}
        desc={
          country
            ? `Overrides apply to ${country.name} only. Anything Global marks as not editable stays locked here.`
            : "These defaults apply to every country until a country overrides them. Money values are set in USD and convert to each local currency."
        }
      />
      <Tabs value={tab} onValueChange={(v) => navigate({ search: { tab: v as Tab } })}>
        <TabsList className="bg-surface">
          <TabsTrigger value="common">{a.t("common")}</TabsTrigger>
          <TabsTrigger value="rules">{a.t("rules")}</TabsTrigger>
          <TabsTrigger value="policy">{a.t("policy")}</TabsTrigger>
          <TabsTrigger value="terms">{a.t("terms")}</TabsTrigger>
        </TabsList>
        <TabsContent value="common" className="mt-4"><SettingList group="common" /></TabsContent>
        <TabsContent value="rules" className="mt-4"><SettingList group="rules" /></TabsContent>
        <TabsContent value="policy" className="mt-4"><PolicyEditor field="policy" /></TabsContent>
        <TabsContent value="terms" className="mt-4"><PolicyEditor field="terms" /></TabsContent>
      </Tabs>
    </div>
  );
}

function SettingList({ group }: { group: "common" | "rules" }) {
  const a = useAdmin();
  const country = getCountry(a.scope.country);
  const defs = SETTING_DEFS.filter((d) => d.group === group);

  const write = (key: string, v: SettingValue | undefined) => {
    if (!country) {
      if (v) a.update((d) => ({ ...d, globalSettings: { ...d.globalSettings, [key]: v } }), `Global setting ${key} updated`);
      return;
    }
    a.update((d) => {
      const cur = { ...(d.overrides[country.code] ?? {}) };
      if (v) cur[key] = v;
      else delete cur[key];
      return { ...d, overrides: { ...d.overrides, [country.code]: cur } };
    }, `${country.code} setting ${key} ${v ? "overridden" : "inherits global"}`);
  };

  return (
    <div className="panel divide-y">
      <div className="hidden grid-cols-[1fr_8rem_6rem_6rem_7rem] gap-3 px-5 py-2.5 text-xs text-muted-foreground md:grid">
        <span>Setting</span><span>{group === "rules" ? "Value" : ""}</span><span>Enabled</span><span>Editable</span><span>Source</span>
      </div>
      {defs.map((def) => (
        <Row key={def.key} def={def} country={country?.code ?? null} currency={country?.currency ?? "USD"} write={write} />
      ))}
    </div>
  );
}

function Row({
  def, country, currency, write,
}: { def: SettingDef; country: string | null; currency: string; write: (k: string, v: SettingValue | undefined) => void }) {
  const a = useAdmin();
  const r = resolveSetting(def.key, a.globalSettings, a.overrides, country, a.rates);
  const unit = def.type === "money" ? currency : def.type === "percent" ? "%" : def.type === "days" ? "days" : "";
  const base: SettingValue = { enabled: r.enabled, editable: r.editable, ...(r.value !== undefined ? { value: r.value } : {}) };
  return (
    <div className={cn("grid items-center gap-3 px-5 py-3 md:grid-cols-[1fr_8rem_6rem_6rem_7rem]", r.locked && "opacity-70")}>
      <div>
        <div className="flex items-center gap-1.5 text-sm font-medium">{def.label} {r.locked && <Lock className="size-3.5 text-warning" />}</div>
        <div className="text-xs text-muted-foreground">{def.help}</div>
      </div>
      <div>
        {def.type !== "toggle" && (
          <div className="flex items-center gap-1.5">
            <Input
              key={`${country}-${def.key}-${r.value}`}
              type="number"
              defaultValue={r.value}
              disabled={r.locked}
              className="h-8 bg-surface font-mono"
              onBlur={(e) => {
                const v = Number(e.target.value);
                if (!Number.isNaN(v) && v !== r.value) write(def.key, { ...base, value: v });
              }}
              aria-label={def.label}
            />
            <span className="font-mono text-xs text-muted-foreground">{unit}</span>
          </div>
        )}
      </div>
      <Switch checked={r.enabled} disabled={r.locked} onCheckedChange={(v) => write(def.key, { ...base, enabled: v })} aria-label={`${def.label} enabled`} />
      <Switch
        checked={country ? !r.locked : r.editable}
        disabled={!!country}
        onCheckedChange={(v) => write(def.key, { ...base, editable: v })}
        aria-label={`${def.label} editable by countries`}
        title={country ? "Only Global can change who may edit" : "Allow countries to override"}
      />
      <div className="flex items-center gap-1.5">
        <span className={cn("chip", r.source === "country" && "!border-saffron/40 !text-saffron")}>{r.source}</span>
        {country && r.source === "country" && (
          <Button variant="ghost" size="icon" className="size-7" onClick={() => write(def.key, undefined)} title="Inherit global">
            <Undo2 className="size-3.5" />
          </Button>
        )}
      </div>
    </div>
  );
}

function PolicyEditor({ field }: { field: "policy" | "terms" }) {
  const a = useAdmin();
  const country = getCountry(a.scope.country);
  const key = country?.code ?? "GLOBAL";
  const own = a.policies[key];
  const doc = own ?? a.policies["GLOBAL"]!;
  const [text, setText] = useState(doc[field]);
  const [lastKey, setLastKey] = useState(key + field);
  if (lastKey !== key + field) {
    setLastKey(key + field);
    setText(doc[field]);
  }
  const publish = () => {
    a.update((d) => {
      const prev = d.policies[key] ?? { ...d.policies["GLOBAL"]!, version: 0 };
      return {
        ...d,
        policies: { ...d.policies, [key]: { ...prev, [field]: text, version: prev.version + 1, publishedAt: new Date().toISOString().slice(0, 10) } },
      };
    }, `${key} ${field} published`);
    toast.success(`${field === "policy" ? "Business policy" : "Terms"} published for ${country?.name ?? "Global"}`);
  };
  return (
    <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
      <section className="panel space-y-3 p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="chip">scope <b>{key}</b></span>
          <span className="chip">version <b>v{own?.version ?? 0}</b></span>
          <span className="chip">published <b>{own?.publishedAt ?? "—"}</b></span>
          {!own && <span className="chip !border-saffron/40 !text-saffron">inherits global</span>}
        </div>
        <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={12} className="bg-surface leading-relaxed" />
        <div className="flex justify-end">
          <Button variant="hero" onClick={publish}><Send /> {a.t("publish")} v{(own?.version ?? 0) + 1}</Button>
        </div>
      </section>
      <section className="panel p-5 text-sm">
        <h3 className="font-semibold">How versions work</h3>
        <ul className="mt-3 list-disc space-y-2 ps-5 text-muted-foreground">
          <li>Each publish creates a new immutable version for this scope.</li>
          <li>Orders keep the version that was live when they were placed.</li>
          <li>A country without its own version shows the Global text.</li>
          <li>Publishing for a country never changes Global or other countries.</li>
        </ul>
      </section>
    </div>
  );
}
