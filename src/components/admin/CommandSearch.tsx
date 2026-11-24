import { useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo } from "react";

import {
  CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList,
} from "@/components/ui/command";
import { CURRENCIES } from "@/lib/admin/currency";
import { COUNTRIES } from "@/lib/admin/geo";
import { allGroups, MODULES, type ModuleId } from "@/lib/admin/modules";
import { STORES } from "@/lib/admin/network";
import { REWARD_PROGRAMS } from "@/lib/admin/rewards";
import { SETTING_DEFS } from "@/lib/admin/settings";
import { useAdmin } from "@/lib/admin/store";

type Item = { id: string; label: string; hint: string; run: () => void };

export function CommandSearch({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const a = useAdmin();
  const navigate = useNavigate();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOpenChange]);

  const groups = useMemo(() => {
    const done = (fn: () => void) => () => {
      fn();
      onOpenChange(false);
    };
    const pages: Item[] = [
      { id: "p-dash", label: a.t("dashboard"), hint: "Page", run: done(() => navigate({ to: "/" })) },
      { id: "p-countries", label: a.t("countries"), hint: "Page", run: done(() => navigate({ to: "/countries" })) },
      { id: "p-modules", label: a.t("modules"), hint: "Page", run: done(() => navigate({ to: "/modules" })) },
      { id: "p-currency", label: a.t("currency"), hint: "Page", run: done(() => navigate({ to: "/currency" })) },
      { id: "p-rewards", label: a.t("rewards"), hint: "Page", run: done(() => navigate({ to: "/rewards" })) },
      { id: "p-lang", label: a.t("languages"), hint: "Page", run: done(() => navigate({ to: "/languages" })) },
      { id: "p-stores", label: a.t("stores"), hint: "Page", run: done(() => navigate({ to: "/stores" })) },
      { id: "p-zones", label: a.t("zones"), hint: "Page · create zone", run: done(() => navigate({ to: "/zones" })) },
      { id: "p-addons", label: a.t("addons"), hint: "Page", run: done(() => navigate({ to: "/addons" })) },
      { id: "p-reports", label: a.t("reports"), hint: "Page", run: done(() => navigate({ to: "/reports" })) },
      ...(["common", "rules", "policy", "terms"] as const).map((tab) => ({
        id: `p-set-${tab}`,
        label: `${a.t("settings")} · ${tab === "common" ? a.t("common") : tab === "rules" ? a.t("rules") : tab === "policy" ? a.t("policy") : a.t("terms")}`,
        hint: "Settings",
        run: done(() => navigate({ to: "/settings", search: { tab } })),
      })),
    ];
    const settings: Item[] = SETTING_DEFS.map((d) => ({
      id: `s-${d.key}`, label: d.label, hint: `Setting · ${d.group}`,
      run: done(() => navigate({ to: "/settings", search: { tab: d.group } })),
    }));
    const countries: Item[] = COUNTRIES.map((c) => ({
      id: `c-${c.code}`, label: `${c.flag} ${c.name}`, hint: `Country · ${c.currency}`,
      run: done(() => { a.setScope({ country: c.code }); navigate({ to: "/" }); }),
    }));
    const modules: Item[] = MODULES.map((m) => ({
      id: `m-${m.id}`, label: m.name, hint: "ERP engine",
      run: done(() => { a.setScope({ module: m.id }); navigate({ to: "/workspace/$moduleId", params: { moduleId: m.id } }); }),
    }));
    const features: Item[] = MODULES.flatMap((m) =>
      allGroups(m).flatMap((g) =>
        g.features.map((f) => ({
          id: `f-${m.id}-${g.id}-${f.id}`, label: f.name, hint: `${m.short} · ${g.name}`,
          run: done(() => {
            a.setScope({ module: m.id as ModuleId });
            navigate({ to: "/workspace/$moduleId/$featureId", params: { moduleId: m.id, featureId: f.id } });
          }),
        })),
      ),
    );
    const programs: Item[] = REWARD_PROGRAMS.map((p) => ({
      id: `r-${p.id}`, label: p.name, hint: `Reward · ${p.asset}`, run: done(() => navigate({ to: "/rewards" })),
    }));
    const currencies: Item[] = CURRENCIES.map((c) => ({
      id: `cur-${c.code}`, label: `${c.code} · ${c.name}`, hint: "Currency", run: done(() => { a.setScope({ currency: c.code }); navigate({ to: "/currency" }); }),
    }));
    const stores: Item[] = STORES.map((s) => ({
      id: `st-${s.id}`, label: s.name, hint: `${s.kind} · ${s.cityName}, ${s.country}`,
      run: done(() => { a.setScope({ country: s.country }); a.setScope({ regionId: s.regionId }); a.setScope({ cityId: s.cityId, storeId: s.id }); navigate({ to: "/stores" }); }),
    }));
    const zones: Item[] = a.zones.map((z) => ({
      id: `z-${z.id}`, label: z.name, hint: `Zone · ${z.country}`,
      run: done(() => { a.setScope({ country: z.country }); a.setScope({ zoneId: z.id }); navigate({ to: "/zones" }); }),
    }));
    return [
      ["Pages & buttons", pages], ["ERP engines", modules], ["Features", features], ["Settings", settings],
      ["Countries", countries], ["Rewards", programs], ["Currencies", currencies], ["Zones", zones], ["Stores & sellers", stores],
    ] as const;
  }, [a, navigate, onOpenChange]);

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput placeholder={a.t("search")} />
      <CommandList className="max-h-[60vh]">
        <CommandEmpty>Nothing matches that search.</CommandEmpty>
        {groups.map(([name, items]) => (
          <CommandGroup key={name} heading={name}>
            {items.map((i) => (
              <CommandItem key={i.id} value={`${i.label} ${i.hint}`} onSelect={i.run}>
                <span className="truncate">{i.label}</span>
                <span className="ms-auto truncate text-xs text-muted-foreground">{i.hint}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        ))}
      </CommandList>
    </CommandDialog>
  );
}
