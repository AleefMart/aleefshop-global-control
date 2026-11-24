import { createFileRoute } from "@tanstack/react-router";
import { Check, Plus, Puzzle } from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { convert, formatMoney } from "@/lib/admin/currency";
import { getCountry } from "@/lib/admin/geo";
import { displayCurrency } from "@/lib/admin/scope";
import { useAdmin } from "@/lib/admin/store";

export const Route = createFileRoute("/addons")({
  head: () => ({
    meta: [
      { title: "Add-on studio — AleefShop Orbit" },
      { name: "description", content: "Install marketplace and user-collaboration add-ons globally or per country." },
      { property: "og:title", content: "Add-on studio — AleefShop Orbit" },
      { property: "og:description", content: "Install marketplace and user-collaboration add-ons globally or per country." },
    ],
  }),
  component: AddonsPage,
});

const ADDONS = [
  { id: "group-buy", name: "Group buying", cat: "User collaboration", usd: 49, desc: "Friends and neighbours pool orders to unlock tier prices." },
  { id: "shared-cart", name: "Shared family cart", cat: "User collaboration", usd: 19, desc: "One cart, many contributors, one delivery." },
  { id: "community", name: "Community hub", cat: "User collaboration", usd: 29, desc: "Q&A, recipes and reviews around products and stores." },
  { id: "creator-store", name: "Creator storefronts", cat: "User collaboration", usd: 39, desc: "Members curate shops and earn affiliate rewards." },
  { id: "live-commerce", name: "Live shopping", cat: "Commerce", usd: 89, desc: "Live video sessions with in-stream checkout." },
  { id: "subscriptions", name: "Subscription boxes", cat: "Commerce", usd: 35, desc: "Recurring baskets for grocery, pharmacy and pet care." },
  { id: "whatsapp", name: "WhatsApp ordering", cat: "Commerce", usd: 25, desc: "Order and track through WhatsApp chat." },
  { id: "pos-hardware", name: "POS hardware bridge", cat: "Operations", usd: 15, desc: "Scales, scanners, printers and cash drawers." },
  { id: "fleet", name: "Delivery fleet", cat: "Operations", usd: 59, desc: "Rider app, cash-in-hand limits and live tracking." },
  { id: "multi-warehouse", name: "Multi-warehouse", cat: "Operations", usd: 45, desc: "Stock across warehouses with transfers." },
  { id: "loyalty-tiers", name: "Loyalty ranks", cat: "Engagement", usd: 39, desc: "Silver to Diamond ranks wired to reward ledgers." },
  { id: "ai-assist", name: "AI merchandising assistant", cat: "Engagement", usd: 69, desc: "Suggests assortments and reminders; never posts ledger entries." },
];

function AddonsPage() {
  const a = useAdmin();
  const scopeKey = a.scope.country ?? "GLOBAL";
  const country = getCountry(a.scope.country);
  const cur = displayCurrency(a.scope);
  const cats = [...new Set(ADDONS.map((x) => x.cat))];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Installing for ${country ? `${country.flag} ${country.name}` : "all countries"}`}
        title="Add-on studio"
        desc="Add-ons extend any ERP engine. Global installs reach every market; a country install stays local."
      />
      {cats.map((cat) => (
        <section key={cat}>
          <h2 className="eyebrow mb-3">{cat}</h2>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {ADDONS.filter((x) => x.cat === cat).map((ad) => {
              const scopes = a.addons[ad.id] ?? [];
              const inherited = scopes.includes("GLOBAL") && scopeKey !== "GLOBAL";
              const installed = scopes.includes(scopeKey) || inherited;
              return (
                <div key={ad.id} className="panel flex flex-col p-5">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex size-8 items-center justify-center rounded-md bg-surface-2 text-saffron"><Puzzle className="size-4" /></span>
                    <span className="font-semibold">{ad.name}</span>
                  </div>
                  <p className="mt-2 flex-1 text-sm text-muted-foreground">{ad.desc}</p>
                  <div className="mt-3 flex flex-wrap gap-1">
                    {scopes.map((s) => <span key={s} className="chip">{s === "GLOBAL" ? "🌐 global" : `${getCountry(s)?.flag} ${s}`}</span>)}
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t pt-3">
                    <span className="font-mono text-sm">{formatMoney(convert(ad.usd, "USD", cur, a.rates), cur)}<span className="text-muted-foreground">/mo</span></span>
                    <Button
                      size="sm"
                      variant={installed ? "jade" : "hero"}
                      disabled={inherited}
                      onClick={() => {
                        a.update(
                          (d) => {
                            const cur2 = d.addons[ad.id] ?? [];
                            const next = cur2.includes(scopeKey) ? cur2.filter((x) => x !== scopeKey) : [...cur2, scopeKey];
                            return { ...d, addons: { ...d.addons, [ad.id]: next } };
                          },
                          `${ad.name} ${installed ? "removed from" : "installed in"} ${scopeKey}`,
                        );
                        toast.success(`${ad.name} ${installed ? "removed" : "installed"} · ${scopeKey}`);
                      }}
                    >
                      {inherited ? <><Check /> Via global</> : installed ? <><Check /> Installed</> : <><Plus /> Install</>}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
