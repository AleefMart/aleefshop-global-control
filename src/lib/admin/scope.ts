import { COUNTRIES, getCountry } from "./geo";
import type { ModuleId } from "./modules";
import { nearbyZones, type Store, type Zone } from "./network";

export type Scope = {
  country: string | null;
  currency: string; // "AUTO" follows the country
  regionId: string | null;
  cityId: string | null;
  areaId: string | null;
  storeId: string | null;
  zoneId: string | null;
  nearby: boolean;
  module: ModuleId | null;
};

export const EMPTY_SCOPE: Scope = {
  country: null, currency: "AUTO", regionId: null, cityId: null, areaId: null,
  storeId: null, zoneId: null, nearby: false, module: null,
};

export function displayCurrency(scope: Scope): string {
  if (scope.currency !== "AUTO") return scope.currency;
  return getCountry(scope.country)?.currency ?? "BDT";
}

export type ModuleMatrix = Record<string, ModuleId[]>;

export function seedModuleMatrix(): ModuleMatrix {
  return Object.fromEntries(COUNTRIES.map((c) => [c.code, [...c.modules]]));
}

/** Every filter narrows the result: country → region → city → area → store, zone (+nearby), module. */
export function filterStores(scope: Scope, stores: Store[], zones: Zone[], matrix: ModuleMatrix): Store[] {
  let zoneCities: Set<string> | null = null;
  if (scope.zoneId) {
    const z = zones.find((x) => x.id === scope.zoneId);
    if (z) {
      const list = scope.nearby ? [z, ...nearbyZones(z, zones)] : [z];
      zoneCities = new Set(list.flatMap((x) => x.cityIds));
    }
  }
  return stores.filter((s) => {
    if (!(matrix[s.country] ?? []).includes(s.module)) return false;
    if (scope.country && s.country !== scope.country) return false;
    if (scope.regionId && s.regionId !== scope.regionId) return false;
    if (scope.cityId && s.cityId !== scope.cityId) return false;
    if (scope.areaId && s.areaId !== scope.areaId) return false;
    if (scope.storeId && s.id !== scope.storeId) return false;
    if (zoneCities && !zoneCities.has(s.cityId)) return false;
    if (scope.module && s.module !== scope.module) return false;
    return true;
  });
}

export function scopeDepth(scope: Scope): string {
  if (scope.storeId) return "store";
  if (scope.zoneId) return scope.nearby ? "zone+nearby" : "zone";
  if (scope.areaId) return "area";
  if (scope.cityId) return "city";
  if (scope.regionId) return "region";
  if (scope.country) return "country";
  return "global";
}
