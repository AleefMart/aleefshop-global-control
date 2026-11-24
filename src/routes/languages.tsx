import { createFileRoute } from "@tanstack/react-router";
import { Check } from "lucide-react";

import { PageHeader, SectionTitle } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { COUNTRIES } from "@/lib/admin/geo";
import { DICTS, LANGUAGES, type Lang, type TKey } from "@/lib/admin/i18n";
import { useAdmin } from "@/lib/admin/store";

export const Route = createFileRoute("/languages")({
  head: () => ({
    meta: [
      { title: "Languages — AleefShop Orbit" },
      { name: "description", content: "Interface languages, right-to-left support and default languages per country." },
      { property: "og:title", content: "Languages — AleefShop Orbit" },
      { property: "og:description", content: "Interface languages, right-to-left support and default languages per country." },
    ],
  }),
  component: LanguagesPage,
});

const SAMPLE: TKey[] = ["dashboard", "countries", "modules", "currency", "rewards", "stores", "zones", "settings", "policy", "terms", "save", "publish"];

function LanguagesPage() {
  const a = useAdmin();
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Multi-language" title="Languages" desc="Switch the whole panel's language. Arabic and Urdu flip the layout right-to-left." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6">
        {LANGUAGES.map((l) => {
          const markets = COUNTRIES.filter((c) => c.languages.includes(l.code));
          const on = a.lang === l.code;
          return (
            <div key={l.code} className={`panel p-4 ${on ? "border-primary/60 shadow-glow" : ""}`}>
              <div className="font-display text-xl font-bold">{l.native}</div>
              <div className="text-xs text-muted-foreground">{l.name} · {l.rtl ? "RTL" : "LTR"}</div>
              <div className="mt-2 text-lg">{markets.map((m) => m.flag).join(" ")}</div>
              <Button size="sm" className="mt-3 w-full" variant={on ? "jade" : "soft"} onClick={() => a.update((d) => ({ ...d, lang: l.code as Lang }))}>
                {on ? <><Check /> In use</> : "Use"}
              </Button>
            </div>
          );
        })}
      </div>
      <section className="panel overflow-x-auto p-5">
        <SectionTitle>Translation preview</SectionTitle>
        <table className="w-full min-w-[860px] text-sm">
          <thead className="text-xs text-muted-foreground">
            <tr className="border-b">{LANGUAGES.map((l) => <th key={l.code} className="py-2 text-start font-medium">{l.native}</th>)}</tr>
          </thead>
          <tbody>
            {SAMPLE.map((k) => (
              <tr key={k} className="border-b last:border-0">
                {LANGUAGES.map((l) => <td key={l.code} dir={l.rtl ? "rtl" : "ltr"} className="py-2">{DICTS[l.code][k]}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
