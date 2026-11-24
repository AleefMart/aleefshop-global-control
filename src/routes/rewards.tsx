import { createFileRoute } from "@tanstack/react-router";
import { Gift, MapPin, Undo2 } from "lucide-react";
import { useState } from "react";

import { PageHeader, SectionTitle } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { convert, formatMoney } from "@/lib/admin/currency";
import { COUNTRIES, getCountry } from "@/lib/admin/geo";
import {
  pointsEarned, redeemValue, resolveRewardRules, REWARD_PROGRAMS, type RewardRules,
} from "@/lib/admin/rewards";
import { useAdmin } from "@/lib/admin/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/rewards")({
  head: () => ({
    meta: [
      { title: "Rewards & conversion — AleefShop Orbit" },
      { name: "description", content: "Reward point rules per country, converted by real currency value and the member's current location." },
      { property: "og:title", content: "Rewards & conversion — AleefShop Orbit" },
      { property: "og:description", content: "Reward point rules per country, converted by real currency value and the member's current location." },
    ],
  }),
  component: RewardsPage,
});

const FIELDS: { key: keyof RewardRules; label: string; hint: string; step?: string }[] = [
  { key: "earnPointsPerUSD", label: "Points per 1 USD spent", hint: "earn rate on settled orders", step: "0.1" },
  { key: "pointValueUSD", label: "Value of 1 point (USD)", hint: "redemption value", step: "0.001" },
  { key: "minRedeemPoints", label: "Minimum to redeem", hint: "points" },
  { key: "expiryDays", label: "Expiry", hint: "days after earning" },
  { key: "crossBorderFeePct", label: "Cross-border fee %", hint: "when redeemed outside home country", step: "0.5" },
];

function RewardsPage() {
  const a = useAdmin();
  const country = getCountry(a.scope.country);
  const rules = resolveRewardRules(a.rewardGlobal, a.rewardOverrides, country?.code);
  const ov = country ? (a.rewardOverrides[country.code] ?? {}) : {};

  const setRule = (key: keyof RewardRules, value: number | boolean | undefined) => {
    if (!country) {
      a.update((d) => ({ ...d, rewardGlobal: { ...d.rewardGlobal, [key]: value } }), `Global reward ${key} → ${String(value)}`);
      return;
    }
    a.update((d) => {
      const cur = { ...(d.rewardOverrides[country.code] ?? {}) };
      if (value === undefined) delete cur[key];
      else (cur as Record<string, unknown>)[key] = value;
      return { ...d, rewardOverrides: { ...d.rewardOverrides, [country.code]: cur } };
    }, `${country.code} reward ${key} → ${value === undefined ? "inherit" : String(value)}`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={country ? `${country.flag} ${country.name} override layer` : "Global reward rules"}
        title="Rewards & conversion"
        desc="Points are earned on the USD value of a settled order and redeemed in the currency of where the member is right now. Country overrides never change Global rules."
      />

      <div className="grid gap-6 xl:grid-cols-[1.1fr_1fr]">
        <section className="panel p-5">
          <SectionTitle right={<span className="chip">{country ? `override · ${country.code}` : "global"}</span>}>Point rules</SectionTitle>
          <div className="space-y-3">
            {FIELDS.map((f) => {
              const overridden = country && ov[f.key] !== undefined;
              return (
                <div key={f.key} className={cn("grid items-center gap-3 rounded-lg border bg-surface p-3 sm:grid-cols-[1fr_9rem_auto]", overridden && "border-saffron/40")}>
                  <div>
                    <div className="text-sm font-medium">{f.label}</div>
                    <div className="text-xs text-muted-foreground">
                      {f.hint}{country && <> · global <b className="font-mono">{String(a.rewardGlobal[f.key])}</b></>}
                    </div>
                  </div>
                  <Input
                    key={`${country?.code}-${f.key}-${String(rules[f.key])}`}
                    type="number"
                    step={f.step ?? "1"}
                    defaultValue={Number(rules[f.key])}
                    onBlur={(e) => {
                      const v = Number(e.target.value);
                      if (!Number.isNaN(v) && v !== rules[f.key]) setRule(f.key, v);
                    }}
                    className="h-8 bg-background font-mono"
                    aria-label={f.label}
                  />
                  {country ? (
                    <Button size="sm" variant="ghost" disabled={!overridden} onClick={() => setRule(f.key, undefined)} title="Inherit global">
                      <Undo2 /> Inherit
                    </Button>
                  ) : <span />}
                </div>
              );
            })}
            <div className="flex items-center justify-between rounded-lg border bg-surface p-3">
              <div>
                <div className="text-sm font-medium">Redeem in current-location currency</div>
                <div className="text-xs text-muted-foreground">Off pays in the member's home currency</div>
              </div>
              <Switch checked={rules.redeemAtLocation} onCheckedChange={(v) => setRule("redeemAtLocation", v)} aria-label="Redeem at location" />
            </div>
          </div>
        </section>
        <Simulator />
      </div>

      <section className="panel overflow-x-auto p-5">
        <SectionTitle>Conversion by market</SectionTitle>
        <table className="w-full min-w-[760px] text-sm">
          <thead className="text-xs text-muted-foreground">
            <tr className="border-b">
              {["Market", "Earn rate", "100 local spent →", "1,000 points =", "Min redeem", "Source"].map((h) => <th key={h} className="py-2 text-start font-medium">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {COUNTRIES.map((c) => {
              const r = resolveRewardRules(a.rewardGlobal, a.rewardOverrides, c.code);
              const has = Object.keys(a.rewardOverrides[c.code] ?? {}).length > 0;
              return (
                <tr key={c.code} className="border-b last:border-0 hover:bg-surface">
                  <td className="py-2.5 font-medium">{c.flag} {c.name}</td>
                  <td className="py-2.5 font-mono">{r.earnPointsPerUSD} / USD</td>
                  <td className="py-2.5 font-mono">{pointsEarned(100, c.currency, r, a.rates)} pts</td>
                  <td className="py-2.5 font-mono text-saffron">{formatMoney(convert(1000 * r.pointValueUSD, "USD", c.currency, a.rates), c.currency)}</td>
                  <td className="py-2.5 font-mono">{r.minRedeemPoints}</td>
                  <td className="py-2.5"><span className={cn("chip", has && "!border-saffron/40 !text-saffron")}>{has ? "country override" : "global"}</span></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      <section className="panel p-5">
        <SectionTitle right={<span className="chip">separate ledgers</span>}>Reward programs · {country?.name ?? "Global"}</SectionTitle>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {REWARD_PROGRAMS.map((p) => {
            const key = `${country?.code ?? "GLOBAL"}:${p.id}`;
            const on = !a.programsOff.includes(key) && !a.programsOff.includes(`GLOBAL:${p.id}`);
            return (
              <div key={p.id} className="rounded-xl border bg-surface p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Gift className="size-4 text-saffron" />
                    <span className="font-semibold">{p.name}</span>
                  </div>
                  <Switch
                    checked={on}
                    aria-label={`Enable ${p.name}`}
                    onCheckedChange={(v) =>
                      a.update((d) => ({ ...d, programsOff: v ? d.programsOff.filter((x) => x !== key) : [...d.programsOff, key] }), `${p.name} ${v ? "on" : "off"} (${country?.code ?? "GLOBAL"})`)
                    }
                  />
                </div>
                <p className="mt-2 text-sm text-muted-foreground">{p.desc}</p>
                <div className="mt-3 flex gap-1.5">
                  <span className="chip">{p.asset}</span>
                  <span className="chip">{p.engine}</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function Simulator() {
  const a = useAdmin();
  const [home, setHome] = useState(a.scope.country ?? "BD");
  const homeC = getCountry(home)!;
  const [amount, setAmount] = useState("2500");
  const [balance, setBalance] = useState("1200");
  const loc = a.location ?? home;
  const rules = resolveRewardRules(a.rewardGlobal, a.rewardOverrides, home);
  const earned = pointsEarned(Number(amount) || 0, homeC.currency, rules, a.rates);
  const red = redeemValue({ points: Number(balance) || 0, homeCountry: home, locationCountry: loc, global: a.rewardGlobal, overrides: a.rewardOverrides, rates: a.rates });
  const locC = getCountry(loc)!;

  return (
    <section className="hero-panel p-5">
      <SectionTitle right={<span className="chip"><MapPin className="size-3 text-saffron" /> {locC.flag} {locC.name}</span>}>Member simulator</SectionTitle>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1.5">
          <span className="eyebrow">Home country</span>
          <Select value={home} onValueChange={setHome}>
            <SelectTrigger className="bg-surface"><SelectValue /></SelectTrigger>
            <SelectContent>{COUNTRIES.map((c) => <SelectItem key={c.code} value={c.code}>{c.flag} {c.name}</SelectItem>)}</SelectContent>
          </Select>
        </label>
        <label className="space-y-1.5">
          <span className="eyebrow">Current location</span>
          <Select value={loc} onValueChange={(v) => a.update((d) => ({ ...d, location: v }))}>
            <SelectTrigger className="bg-surface"><SelectValue /></SelectTrigger>
            <SelectContent>{COUNTRIES.map((c) => <SelectItem key={c.code} value={c.code}>{c.flag} {c.name}</SelectItem>)}</SelectContent>
          </Select>
        </label>
        <label className="space-y-1.5">
          <span className="eyebrow">Order value ({homeC.currency})</span>
          <Input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" className="bg-surface font-mono" />
        </label>
        <label className="space-y-1.5">
          <span className="eyebrow">Points balance</span>
          <Input value={balance} onChange={(e) => setBalance(e.target.value)} inputMode="numeric" className="bg-surface font-mono" />
        </label>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border bg-surface p-4">
          <div className="eyebrow">Points earned</div>
          <div className="mt-1 font-display text-3xl font-bold text-primary">{earned.toLocaleString()}</div>
          <div className="text-xs text-muted-foreground">
            {formatMoney(Number(amount) || 0, homeC.currency)} = {formatMoney(convert(Number(amount) || 0, homeC.currency, "USD", a.rates), "USD")} × {rules.earnPointsPerUSD}
          </div>
        </div>
        <div className="rounded-xl border bg-surface p-4">
          <div className="eyebrow">Redeem value</div>
          <div className="mt-1 font-display text-3xl font-bold text-saffron">{formatMoney(red.amount, red.currency)}</div>
          <div className="text-xs text-muted-foreground">
            {red.crossBorder ? `cross-border · ${red.feePct}% fee` : "home market · no fee"} · {red.eligible ? "eligible" : `needs ${rules.minRedeemPoints} pts`}
          </div>
        </div>
      </div>
    </section>
  );
}
