import { createFileRoute } from "@tanstack/react-router";
import { CreditCard, Lock, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";

import { Kpi, PageHeader, SectionTitle } from "@/components/admin/ui";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { formatMoney } from "@/lib/admin/currency";
import { getCountry } from "@/lib/admin/geo";
import {
  cheapestPlan, commissionRate, DEFAULT_CONTROL, monthlyEquivalentBDT, PLAN_TYPE_LABEL, planFee,
  seedPlanFor, storeCanToggle, storeWorkspace, type AccessState,
} from "@/lib/admin/plans";
import { isFeatureOn, isModuleOn, useAdmin } from "@/lib/admin/store";
import { useScoped } from "@/lib/admin/use-scoped";
import { cn } from "@/lib/utils";

const TITLE = "Subscription plans & store access — AleefShop Orbit";
const DESC = "Master Admin sets plans, commissions and exactly which ERP workspaces, tabs and features each store super admin gets.";

export const Route = createFileRoute("/subscriptions")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SubscriptionsPage,
});

const STATE_LABEL: Record<AccessState, string> = {
  on: "চালু",
  "master-off": "মাস্টার বন্ধ",
  "country-module-off": "দেশে মডিউল বন্ধ",
  "not-in-plan": "প্ল্যানে নেই",
  "store-off": "স্টোর নিজে বন্ধ",
};

function SubscriptionsPage() {
  const a = useAdmin();
  const { stores, currency } = useScoped();
  const planOf = (id: string, model: string) => a.storePlans[id] ?? seedPlanFor(id, model);
  const [storeId, setStoreId] = useState<string | null>(null);
  const store = stores.find((s) => s.id === storeId) ?? stores[0];

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const s of stores) { const p = planOf(s.id, s.commissionModel); c[p] = (c[p] ?? 0) + 1; }
    return c;
  }, [stores, a.storePlans]);

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Master Admin control" title="প্ল্যান ও স্টোর অ্যাক্সেস" desc="মাস্টার যা চালু করবে আর স্টোরের প্ল্যানে যা আছে — স্টোর সুপার অ্যাডমিন শুধু সেটুকুই পাবে।" />

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        {a.plans.map((p) => (
          <div key={p.id} className="panel p-4">
            <div className="eyebrow">{PLAN_TYPE_LABEL[p.type]}</div>
            <div className="mt-1 font-display text-lg font-semibold">{p.name}</div>
            <div className="mt-2 font-mono text-2xl text-saffron">
              {p.feeBDT ? formatMoney(planFee(p, currency, a.rates), currency) : "ফি নেই"}
              <span className="text-xs text-muted-foreground">{p.type === "yearly" ? " /বছর" : p.feeBDT ? " /মাস" : ""}</span>
            </div>
            <div className="mt-2 text-xs text-muted-foreground">কমিশন {p.commissionPct}%{p.categoryRates ? " · ক্যাটাগরি রেট" : ""}{p.productRates ? " · পণ্য রেট" : ""}</div>
            <div className="mt-1 text-xs text-muted-foreground">{p.groups === "all" ? "সব ফিচার" : `${p.groups.length}টি ফিচার গ্রুপ`} · {p.modules === "all" ? "সব মডিউল" : p.modules.join(", ")}</div>
            <div className="mt-3 chip">{counts[p.id] ?? 0} স্টোর</div>
          </div>
        ))}
      </section>

      <PlanFinder currency={currency} />

      {store ? (
        <StoreAccess storeId={store.id} onPick={setStoreId} planId={planOf(store.id, store.commissionModel)} />
      ) : (
        <div className="panel p-5 text-sm text-muted-foreground">এই স্কোপে কোনো স্টোর নেই।</div>
      )}
    </div>
  );
}

function PlanFinder({ currency }: { currency: string }) {
  const a = useAdmin();
  const [sales, setSales] = useState(200000);
  const [cat, setCat] = useState("grocery");
  const best = cheapestPlan(a.plans, sales, cat);
  return (
    <section className="hero-panel p-5">
      <SectionTitle right={<span className="chip"><Sparkles className="size-3 text-saffron" /> স্মার্ট প্ল্যান ফাইন্ডার</span>}>কোন প্ল্যান সবচেয়ে সাশ্রয়ী?</SectionTitle>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="space-y-1.5">
          <span className="eyebrow">মাসিক বিক্রি (BDT)</span>
          <input type="number" value={sales} onChange={(e) => setSales(Number(e.target.value) || 0)} className="w-full rounded-md border bg-surface px-3 py-2 font-mono text-sm" />
        </label>
        <label className="space-y-1.5">
          <span className="eyebrow">ক্যাটাগরি</span>
          <Select value={cat} onValueChange={setCat}>
            <SelectTrigger className="bg-surface"><SelectValue /></SelectTrigger>
            <SelectContent>{["grocery", "pharmacy", "restaurant", "fashion", "electronics", "b2b"].map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
          </Select>
        </label>
        <div className="rounded-xl border bg-surface p-3">
          <div className="eyebrow">সেরা প্ল্যান</div>
          <div className="font-semibold text-primary">{best?.plan.name}</div>
          <div className="font-mono text-sm">{best ? formatMoney(a.rates[currency]! * best.costBDT, currency) : "—"} /মাস</div>
        </div>
      </div>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="text-xs text-muted-foreground"><tr className="border-b">{["প্ল্যান", "মাসিক ফি", "কমিশন", "মোট খরচ/মাস"].map((h) => <th key={h} className="py-2 text-start font-medium">{h}</th>)}</tr></thead>
          <tbody>
            {a.plans.map((p) => {
              const fee = monthlyEquivalentBDT(p); const rate = commissionRate(p, { category: cat });
              const total = fee + sales * rate / 100;
              return (
                <tr key={p.id} className={cn("border-b last:border-0", best?.plan.id === p.id && "text-primary")}>
                  <td className="py-2">{p.name}</td>
                  <td className="py-2 font-mono">{formatMoney(fee, "BDT")}</td>
                  <td className="py-2 font-mono">{rate}%</td>
                  <td className="py-2 font-mono">{formatMoney(total, "BDT")}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function StoreAccess({ storeId, planId, onPick }: { storeId: string; planId: string; onPick: (id: string) => void }) {
  const a = useAdmin();
  const { stores } = useScoped();
  const store = stores.find((s) => s.id === storeId)!;
  const plan = a.plans.find((p) => p.id === planId) ?? a.plans[0]!;
  const control = a.storeControls[storeId] ?? DEFAULT_CONTROL;
  const country = getCountry(store.country)!;
  const groups = storeWorkspace({
    module: store.module, plan, control,
    countryAllowsModule: isModuleOn(a.matrix, store.country, store.module),
    isMasterOn: (f) => isFeatureOn(a.features, store.country, store.module, f),
  });
  const all = groups.flatMap((g) => g.features);
  const on = all.filter((f) => f.state === "on").length;
  const setControl = (patch: Partial<typeof control>, msg: string) =>
    a.update((d) => ({ ...d, storeControls: { ...d.storeControls, [storeId]: { ...control, ...patch } } }), msg);

  return (
    <section className="panel p-5">
      <SectionTitle right={<span className="chip"><CreditCard className="size-3" /> {plan.name}</span>}>স্টোর ওয়ার্কস্পেস কন্ট্রোল</SectionTitle>
      <div className="grid gap-3 md:grid-cols-4">
        <label className="space-y-1.5 md:col-span-2">
          <span className="eyebrow">স্টোর</span>
          <Select value={storeId} onValueChange={onPick}>
            <SelectTrigger className="bg-surface" aria-label="Store"><SelectValue /></SelectTrigger>
            <SelectContent>{stores.slice(0, 200).map((s) => <SelectItem key={s.id} value={s.id}>{s.name} · {s.country} · {s.module}</SelectItem>)}</SelectContent>
          </Select>
        </label>
        <label className="space-y-1.5">
          <span className="eyebrow">প্ল্যান</span>
          <Select value={plan.id} onValueChange={(v) => a.update((d) => ({ ...d, storePlans: { ...d.storePlans, [storeId]: v } }), `${store.name} plan → ${v}`)}>
            <SelectTrigger className="bg-surface" aria-label="Plan"><SelectValue /></SelectTrigger>
            <SelectContent>{a.plans.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
          </Select>
        </label>
        <div className="flex flex-col justify-end gap-2 text-sm">
          <label className="flex items-center justify-between gap-2">ওয়ার্কস্পেস চালু <Switch checked={control.enabled} onCheckedChange={(v) => setControl({ enabled: v }, `${store.name} workspace ${v ? "enabled" : "suspended"}`)} aria-label="Workspace enabled" /></label>
          <label className="flex items-center justify-between gap-2">স্টোর এডিট করতে পারবে <Switch checked={control.editable} onCheckedChange={(v) => setControl({ editable: v }, `${store.name} editable ${v}`)} aria-label="Store editable" /></label>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label="স্টোর পাবে" value={`${on}/${all.length}`} />
        <Kpi label="দেশ" value={`${country.flag} ${country.currency}`} />
        <Kpi label="কমিশন" value={`${commissionRate(plan, { category: store.module })}%`} />
        <Kpi label="অ্যাড-অন" value={plan.addons.length ? plan.addons.join(", ") : "নেই"} />
      </div>
      <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {groups.map(({ group, features }) => (
          <div key={group.id} className="rounded-xl border bg-surface p-3">
            <div className="mb-2 text-sm font-semibold">{group.name}</div>
            <ul className="space-y-1.5">
              {features.map(({ feature, state }) => {
                const can = storeCanToggle(state, control);
                return (
                  <li key={feature.id} className="flex items-center justify-between gap-2 text-sm">
                    <span className={cn(state !== "on" && "text-muted-foreground")}>{feature.name}</span>
                    <span className="flex items-center gap-2">
                      <span className={cn("chip text-[10px]", state === "on" && "!text-primary")}>{STATE_LABEL[state]}</span>
                      {can ? (
                        <Switch checked={state === "on"} aria-label={`Store toggle ${feature.name}`}
                          onCheckedChange={(v) => setControl({ off: v ? control.off.filter((x) => x !== feature.id) : [...control.off, feature.id] }, `${store.name} ${feature.id} ${v ? "on" : "off"}`)} />
                      ) : <Lock className="size-3.5 text-muted-foreground" />}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
