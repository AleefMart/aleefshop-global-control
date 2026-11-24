import type { ReactNode } from "react";
import {
  ShoppingBasket, Cpu, Factory, Pill, Shirt, Store as StoreIcon, Truck, UtensilsCrossed, type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";
import type { BusinessModule, ModuleId } from "@/lib/admin/modules";

const ICONS: Record<string, LucideIcon> = {
  basket: ShoppingBasket, pill: Pill, utensils: UtensilsCrossed, factory: Factory, store: StoreIcon, truck: Truck, shirt: Shirt, cpu: Cpu,
};

const MOD_TEXT: Record<ModuleId, string> = {
  grocery: "text-mod-grocery", pharmacy: "text-mod-pharmacy", restaurant: "text-mod-restaurant", b2b: "text-mod-b2b",
  ecommerce: "text-mod-ecommerce", parcel: "text-mod-parcel", fashion: "text-mod-fashion", electronics: "text-mod-electronics",
};
const MOD_BG: Record<ModuleId, string> = {
  grocery: "bg-mod-grocery/15 border-mod-grocery/30", pharmacy: "bg-mod-pharmacy/15 border-mod-pharmacy/30",
  restaurant: "bg-mod-restaurant/15 border-mod-restaurant/30", b2b: "bg-mod-b2b/15 border-mod-b2b/30",
  ecommerce: "bg-mod-ecommerce/15 border-mod-ecommerce/30", parcel: "bg-mod-parcel/15 border-mod-parcel/30",
  fashion: "bg-mod-fashion/15 border-mod-fashion/30", electronics: "bg-mod-electronics/15 border-mod-electronics/30",
};

export function moduleText(id: ModuleId) {
  return MOD_TEXT[id];
}

export function ModuleBadge({ m, off, size = "md" }: { m: BusinessModule; off?: boolean; size?: "sm" | "md" | "lg" }) {
  const Icon = ICONS[m.icon] ?? StoreIcon;
  const box = size === "sm" ? "size-6" : size === "lg" ? "size-11" : "size-8";
  const ic = size === "sm" ? "size-3.5" : size === "lg" ? "size-5" : "size-4";
  return (
    <span
      title={m.name}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-md border",
        box,
        off ? "border-border bg-muted text-muted-foreground/50" : cn(MOD_BG[m.id], MOD_TEXT[m.id]),
      )}
    >
      <Icon className={ic} />
    </span>
  );
}

export function PageHeader({
  eyebrow, title, desc, actions,
}: { eyebrow: string; title: ReactNode; desc?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between animate-rise">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1 className="mt-1 text-3xl font-bold md:text-4xl">{title}</h1>
        {desc && <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{desc}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Kpi({
  label, value, hint, delta, icon,
}: { label: string; value: ReactNode; hint?: string; delta?: number; icon?: ReactNode }) {
  return (
    <div className="panel p-4 animate-rise">
      <div className="flex items-start justify-between">
        {icon && <span className="inline-flex size-8 items-center justify-center rounded-md bg-surface-2 text-primary">{icon}</span>}
        {delta !== undefined && (
          <span className={cn("chip", delta >= 0 ? "text-success" : "text-destructive")}>
            {delta >= 0 ? "▲" : "▼"} {Math.abs(delta).toFixed(1)}%
          </span>
        )}
      </div>
      <div className="mt-3 font-display text-2xl font-bold">{value}</div>
      <div className="text-sm text-foreground/80">{label}</div>
      {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
    </div>
  );
}

export function StatusPill({ status }: { status: string }) {
  const tone =
    status === "live" || status === "active"
      ? "text-success border-success/30 bg-success/10"
      : status === "pilot" || status === "pending"
        ? "text-warning border-warning/30 bg-warning/10"
        : "text-destructive border-destructive/30 bg-destructive/10";
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-medium capitalize", tone)}>
      <span className="size-1.5 rounded-full bg-current animate-pulse-dot" />
      {status}
    </span>
  );
}

export function Sparkline({ data, className }: { data: number[]; className?: string }) {
  if (data.length < 2) return null;
  const max = Math.max(...data);
  const min = Math.min(...data);
  const pts = data
    .map((v, i) => `${(i / (data.length - 1)) * 100},${30 - ((v - min) / (max - min || 1)) * 28}`)
    .join(" ");
  return (
    <svg viewBox="0 0 100 32" preserveAspectRatio="none" className={cn("h-8 w-24 text-primary", className)}>
      <polyline points={pts} fill="none" stroke="currentColor" strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="text-base font-semibold">{children}</h2>
      {right}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">{children}</div>;
}
