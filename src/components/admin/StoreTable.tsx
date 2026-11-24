import { StatusPill } from "@/components/admin/ui";
import { convert, formatMoney } from "@/lib/admin/currency";
import { getCountry } from "@/lib/admin/geo";
import type { Store } from "@/lib/admin/network";
import { useAdmin } from "@/lib/admin/store";

export function StoreTable({ stores, currency }: { stores: Store[]; currency: string }) {
  const a = useAdmin();
  if (!stores.length) return <div className="py-6 text-center text-sm text-muted-foreground">No stores match this scope.</div>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] text-sm">
        <thead className="text-xs text-muted-foreground">
          <tr className="border-b">
            {["Store / Seller", "Location", "Model", "Status", "Orders", "GMV"].map((h) => <th key={h} className="py-2 text-start font-medium">{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {stores.map((s) => (
            <tr key={s.id} className="border-b last:border-0 hover:bg-surface">
              <td className="py-2.5">
                <div className="font-medium">{s.name}</div>
                <div className="text-xs capitalize text-muted-foreground">{s.kind} · ★ {s.rating.toFixed(1)}</div>
              </td>
              <td className="py-2.5 text-muted-foreground">{getCountry(s.country)?.flag} {s.areaName}, {s.cityName}</td>
              <td className="py-2.5"><span className="chip">{s.commissionModel}</span></td>
              <td className="py-2.5"><StatusPill status={s.status} /></td>
              <td className="py-2.5 font-mono">{s.orders.toLocaleString()}</td>
              <td className="py-2.5 font-mono">{formatMoney(convert(s.gmvAED, "AED", currency, a.rates), currency, { compact: true })}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
