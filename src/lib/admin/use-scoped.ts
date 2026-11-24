import { useMemo } from "react";

import { STORES } from "./network";
import { summarize } from "./metrics";
import { displayCurrency, filterStores } from "./scope";
import { useAdmin } from "./store";

export function useScoped() {
  const a = useAdmin();
  const currency = displayCurrency(a.scope);
  const stores = useMemo(() => filterStores(a.scope, STORES, a.zones, a.matrix), [a.scope, a.zones, a.matrix]);
  const summary = useMemo(() => summarize(stores, currency, a.rates), [stores, currency, a.rates]);
  return { stores, summary, currency };
}
