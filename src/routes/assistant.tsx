import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Send, Sparkles } from "lucide-react";
import { useState } from "react";

import { PageHeader } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { askAssistant } from "@/lib/admin/assistant.functions";
import { formatMoney } from "@/lib/admin/currency";
import { getCountry } from "@/lib/admin/geo";
import { getModule } from "@/lib/admin/modules";
import { useAdmin } from "@/lib/admin/store";
import { useScoped } from "@/lib/admin/use-scoped";

export const Route = createFileRoute("/assistant")({
  head: () => ({
    meta: [
      { title: "AI assistant — AleefShop Orbit" },
      { name: "description", content: "Ask Claude about stores, sales and modules in your current country and ERP scope." },
      { property: "og:title", content: "AI assistant — AleefShop Orbit" },
      { property: "og:description", content: "Ask Claude about stores, sales and modules in your current scope." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AssistantPage,
});

type Msg = { role: "user" | "assistant"; content: string };
const SUGGEST = ["কোন দোকানের জন্য কোন সাবস্ক্রিপশন প্ল্যান সস্তা হবে?", "এই স্কোপে সবচেয়ে বেশি বিক্রি কোন দোকানে?", "নিষ্ক্রিয় দোকানগুলোর তালিকা দাও", "এই মাসের বিক্রির সারাংশ লেখো"];

function AssistantPage() {
  const a = useAdmin();
  const { stores, summary, currency } = useScoped();
  const ask = useServerFn(askAssistant);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);

  const context = () => {
    const c = getCountry(a.scope.country);
    const m = getModule(a.scope.module);
    const top = [...stores].sort((x, y) => y.gmvBDT - x.gmvBDT).slice(0, 25)
      .map((s) => `${s.name} | ${s.country} | ${s.module} | GMV ${formatMoney(s.gmvBDT, "BDT")} | orders ${s.orders} | ${s.status}`);
    return [
      `Scope: country=${c?.name ?? "Global"}, module=${m?.name ?? "All"}, display currency=${currency}`,
      `Summary: GMV ${formatMoney(summary.gmv, currency)}, orders ${summary.orders}, stores ${summary.stores}, active ${summary.active}`,
      "Top stores (GMV in BDT):", ...top,
      "Points rule: 1 unit of the member's currency = 100 points; country change converts points by real value through BDT.",
      "Subscription plans (fee BDT/period, default commission%, type):",
      ...a.plans.map((p) => `${p.name} | ${p.type} | fee ${p.feeBDT} | commission ${p.commissionPct}% | categories ${JSON.stringify(p.categoryRates ?? {})} | groups ${Array.isArray(p.groups) ? p.groups.join(",") : "all"}`),
      "Store cost per month = monthly fee (yearly/12) + monthly GMV × commission%. Recommend the lowest-cost plan that includes needed features.",
    ].join("\n");
  };

  const send = async (text: string) => {
    const q = text.trim();
    if (!q || busy) return;
    const next = [...msgs, { role: "user" as const, content: q }];
    setMsgs(next); setInput(""); setBusy(true);
    try {
      const r = await ask({ data: { context: context(), messages: next.slice(-20) } });
      setMsgs([...next, { role: "assistant", content: r.text }]);
    } catch {
      setMsgs([...next, { role: "assistant", content: "AI সংযোগ পাওয়া যায়নি (অফলাইন ডেমো ফাইলে AI চলে না)।" }]);
    } finally { setBusy(false); }
  };

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Claude · AI" title={<span className="flex items-center gap-2"><Sparkles className="size-6 text-saffron" /> Orbit AI সহকারী</span>}
        desc="বর্তমান দেশ, মডিউল আর ফিল্টার অনুযায়ী দোকান ও বিক্রি নিয়ে প্রশ্ন করুন।" />
      <section className="panel flex min-h-[420px] flex-col p-5">
        <div className="flex-1 space-y-3">
          {msgs.length === 0 && (
            <div className="flex flex-wrap gap-2">
              {SUGGEST.map((s) => <button key={s} onClick={() => send(s)} className="chip hover:text-primary">{s}</button>)}
            </div>
          )}
          {msgs.map((m, i) => (
            <div key={i} className={m.role === "user" ? "ms-auto max-w-[80%] rounded-xl bg-primary/15 p-3 text-sm" : "max-w-[85%] whitespace-pre-wrap rounded-xl bg-surface p-3 text-sm"}>{m.content}</div>
          ))}
          {busy && <div className="text-sm text-muted-foreground">ভাবছে…</div>}
        </div>
        <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); void send(input); }}>
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="প্রশ্ন লিখুন…" aria-label="Question"
            className="flex-1 rounded-md border bg-background px-3 py-2 text-sm" />
          <Button type="submit" variant="hero" disabled={busy || !input.trim()} aria-label="Send"><Send className="size-4" /></Button>
        </form>
      </section>
    </div>
  );
}
