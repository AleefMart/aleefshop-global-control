import { Switch } from "@/components/ui/switch";
import { isFeatureOn, useAdmin } from "@/lib/admin/store";

export function useFeatureToggle() {
  const a = useAdmin();
  return (module: string, feature: string, v: boolean) => {
    const key = `${a.scope.country ?? "GLOBAL"}:${module}:${feature}`;
    a.update((d) => ({ ...d, features: { ...d.features, [key]: v } }), `${feature} (${module}) ${v ? "enabled" : "disabled"}`);
  };
}

export function FeatureSwitch({ module, feature, label }: { module: string; feature: string; label: string }) {
  const a = useAdmin();
  const toggle = useFeatureToggle();
  const on = isFeatureOn(a.features, a.scope.country, module, feature);
  return <Switch checked={on} onCheckedChange={(v) => toggle(module, feature, v)} aria-label={`Enable ${label}`} />;
}
