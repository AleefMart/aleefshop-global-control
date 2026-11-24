import { Link } from "@tanstack/react-router";
import {
  ArrowLeft, BarChart3, Boxes, Building2, Coins, FileText, Gift, Globe2, Languages, LayoutDashboard,
  MapPinned, Puzzle, Scale, Settings2, ShieldCheck, ShoppingBasket, Sparkles, CreditCard, Store as StoreIcon, ToggleRight,
} from "lucide-react";
import type { ReactNode } from "react";

import { allGroups, getModule, MODULES } from "@/lib/admin/modules";
import { getCountry } from "@/lib/admin/geo";
import { isFeatureOn, useAdmin } from "@/lib/admin/store";
import { cn } from "@/lib/utils";
import { ModuleBadge } from "./ui";

const itemCls =
  "group flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground";
const activeCls = "!bg-sidebar-accent !text-sidebar-accent-foreground font-semibold shadow-[inset_2px_0_0_var(--color-primary)]";

function Section({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <div className="mt-5">
      <div className="eyebrow mb-1.5 px-2.5">{title}</div>
      <nav className="flex flex-col gap-0.5">{children}</nav>
    </div>
  );
}

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const a = useAdmin();
  const { t, scope } = a;
  const country = getCountry(scope.country);
  const mod = getModule(scope.module);
  const enabled = MODULES.filter((m) => !country || (a.matrix[country.code] ?? []).includes(m.id));
  const off = MODULES.filter((m) => country && !(a.matrix[country.code] ?? []).includes(m.id));

  const L = ({ to, icon, children, search }: { to: string; icon: ReactNode; children: ReactNode; search?: Record<string, string> }) => (
    <Link
      to={to as never}
      search={search as never}
      onClick={onNavigate}
      className={itemCls}
      activeProps={{ className: activeCls }}
      activeOptions={{ exact: to === "/", includeSearch: !!search }}
    >
      <span className="text-muted-foreground group-hover:text-primary [&_svg]:size-4">{icon}</span>
      <span className="truncate">{children}</span>
    </Link>
  );

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2.5 px-4 pt-4">
        <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-saffron font-display text-lg font-extrabold text-saffron-foreground shadow-glow">
          A
        </div>
        <div>
          <div className="font-display text-lg font-bold leading-none">AleefShop</div>
          <div className="mt-1 font-mono text-[0.6rem] tracking-[0.2em] text-saffron">ORBIT · MASTER ADMIN</div>
        </div>
      </div>

      <div className="mx-3 mt-4 rounded-xl border bg-surface p-3">
        <div className="flex items-center gap-2">
          <span className="text-2xl leading-none">{country?.flag ?? "🌐"}</span>
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold">{country ? `${country.name} workspace` : "Global workspace"}</div>
            <div className="truncate text-xs text-muted-foreground">
              {country ? `${country.currency} · ${enabled.length}/${MODULES.length} modules` : "All markets · all engines"}
            </div>
          </div>
        </div>
        {mod && (
          <div className="mt-2 flex items-center gap-2 rounded-md bg-sidebar/70 p-1.5">
            <ModuleBadge m={mod} size="sm" />
            <span className="truncate text-xs font-medium">{mod.name}</span>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-2 pb-6">
        <Section title={t("globalControl")}>
          <L to="/" icon={<LayoutDashboard />}>{t("dashboard")}</L>
          <L to="/countries" icon={<Building2 />}>{t("countries")}</L>
          <L to="/modules" icon={<Boxes />}>{t("modules")}</L>
          <L to="/currency" icon={<Coins />}>{t("currency")}</L>
          <L to="/rewards" icon={<Gift />}>{t("rewards")}</L>
          <L to="/languages" icon={<Languages />}>{t("languages")}</L>
        </Section>

        <Section title={t("commerce")}>
          <L to="/stores" icon={<StoreIcon />}>{t("stores")}</L>
          <L to="/zones" icon={<MapPinned />}>{t("zones")}</L>
          <L to="/addons" icon={<Puzzle />}>{t("addons")}</L>
          <L to="/subscriptions" icon={<CreditCard />}>Plans & store access</L>
          <L to="/reports" icon={<BarChart3 />}>{t("reports")}</L>
          <L to="/assistant" icon={<Sparkles />}>AI assistant</L>
          <L to="/grocery" icon={<ShoppingBasket />}>Grocery store panel</L>
        </Section>

        <Section title={country ? `${country.flag} ${t("countryWorkspace")}` : `${t("settings")} · ${t("global")}`}>
          <L to="/settings" search={{ tab: "common" }} icon={<Settings2 />}>{t("common")}</L>
          <L to="/settings" search={{ tab: "rules" }} icon={<Scale />}>{t("rules")}</L>
          <L to="/settings" search={{ tab: "policy" }} icon={<ShieldCheck />}>{t("policy")}</L>
          <L to="/settings" search={{ tab: "terms" }} icon={<FileText />}>{t("terms")}</L>
        </Section>

        {!mod ? (
          <Section title={t("erpEngines")}>
            {enabled.map((m) => (
              <Link
                key={m.id}
                to="/workspace/$moduleId"
                params={{ moduleId: m.id }}
                onClick={() => { a.setScope({ module: m.id }); onNavigate?.(); }}
                className={itemCls}
              >
                <ModuleBadge m={m} size="sm" />
                <span className="truncate">{m.name}</span>
              </Link>
            ))}
            {off.map((m) => (
              <div key={m.id} className={cn(itemCls, "cursor-not-allowed opacity-45 hover:bg-transparent")} title={`Disabled in ${country?.name}`}>
                <ModuleBadge m={m} size="sm" off />
                <span className="truncate">{m.name}</span>
                <span className="ms-auto font-mono text-[0.6rem]">OFF</span>
              </div>
            ))}
          </Section>
        ) : (
          <>
            <div className="mt-5 px-1">
              <button
                onClick={() => a.setScope({ module: null })}
                className="flex w-full items-center gap-1.5 rounded-md px-1.5 py-1 text-xs text-muted-foreground hover:text-foreground"
              >
                <ArrowLeft className="size-3.5" /> All ERP engines
              </button>
              <Link
                to="/workspace/$moduleId"
                params={{ moduleId: mod.id }}
                onClick={onNavigate}
                className={cn(itemCls, "mt-1")}
                activeProps={{ className: activeCls }}
                activeOptions={{ exact: true }}
              >
                <ModuleBadge m={mod} size="sm" />
                <span className="truncate">{mod.short} workspace</span>
              </Link>
            </div>
            {allGroups(mod).map((g) => (
              <Section key={g.id} title={g.name}>
                {g.features.map((f) => {
                  const on = isFeatureOn(a.features, scope.country, mod.id, f.id);
                  return (
                    <Link
                      key={f.id}
                      to="/workspace/$moduleId/$featureId"
                      params={{ moduleId: mod.id, featureId: f.id }}
                      onClick={onNavigate}
                      className={cn(itemCls, !on && "opacity-50")}
                      activeProps={{ className: activeCls }}
                    >
                      <ToggleRight className={cn("size-3.5", on ? "text-primary" : "text-muted-foreground")} />
                      <span className="truncate">{f.name}</span>
                      {!on && <span className="ms-auto font-mono text-[0.6rem]">OFF</span>}
                    </Link>
                  );
                })}
              </Section>
            ))}
          </>
        )}
      </div>

      <div className="flex items-center gap-2.5 border-t px-4 py-3">
        <div className="flex size-8 items-center justify-center rounded-full bg-gradient-jade text-xs font-bold text-primary-foreground">SA</div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium">Super Admin</div>
          <div className="truncate text-xs text-muted-foreground">admin@aleefshop.com</div>
        </div>
        <Globe2 className="size-4 text-muted-foreground" />
      </div>
    </div>
  );
}
