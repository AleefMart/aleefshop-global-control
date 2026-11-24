import { COUNTRIES, type Country } from "./geo";
import { convert } from "./currency";
import type { ModuleId } from "./modules";

export function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export type StoreKind = "store" | "seller";
export type StoreStatus = "active" | "pending" | "suspended";

export type Store = {
  id: string;
  name: string;
  kind: StoreKind;
  module: ModuleId;
  country: string;
  regionId: string;
  cityId: string;
  areaId: string;
  areaName: string;
  cityName: string;
  status: StoreStatus;
  rating: number;
  gmvBDT: number; // trailing 30 days, settled, BDT base
  orders: number;
  commissionModel: "commission" | "subscription";
};

const NAMES: Record<string, string[]> = {
  grocery: ["Fresh Basket", "Daily Mart", "Green Bazaar", "Harvest Hub"],
  pharmacy: ["CarePlus Pharmacy", "MediTrust", "Shifa Chemist"],
  restaurant: ["Spice Route Kitchen", "Tandoor House", "Saffron Bowl", "Grill Theory"],
  b2b: ["Wholesale Hub", "Prime Traders", "Bulk Depot"],
  ecommerce: ["Trend Bazaar", "CartNest", "Urban Shelf"],
  parcel: ["SwiftDrop Courier", "Parcel Point"],
  "fish-seafood": ["Sea Catch", "Bay Fresh Fish"], meat: ["Halal Meat House", "Prime Cuts"],
  "vegetables-fruits": ["Farm Fresh", "Green Orchard"], "delivery-rider": ["Rider Hub"], "personal-shopper": ["ShopForMe"],
  "passenger-ride": ["City Ride"], "car-rental": ["Drive Easy Rentals"], services: ["HomeFix Services"],
  "buy-sell": ["Bazaar Classifieds"], auction: ["Bid House"], appointment: ["CareSlot Clinic"], booking: ["StayBook"],
  digital: ["Digi Vault"], library: ["Page Turner Books"],
};

const AVG_TICKET_BDT: Record<string, number> = {
  grocery: 95, pharmacy: 70, restaurant: 55, b2b: 1400, ecommerce: 180, parcel: 25, "fish-seafood": 120, meat: 150, "vegetables-fruits": 40, "delivery-rider": 20,
  "personal-shopper": 90, "passenger-ride": 12, "car-rental": 300, services: 85, "buy-sell": 200, auction: 900, appointment: 45, booking: 260, digital: 30, library: 22,
};

function buildStores(): Store[] {
  const out: Store[] = [];
  for (const c of COUNTRIES) {
    const scale = c.status === "paused" ? 0.25 : c.status === "pilot" ? 0.5 : c.plan === "scale" ? 1.4 : 1;
    for (const r of c.regions)
      for (const city of r.cities)
        for (const a of city.areas) {
          const n = 3 + (hash(a.id) % 4);
          const offset = hash(a.id + "m");
          for (let i = 0; i < n; i++) {
            const h = hash(`${a.id}#${i}`);
            const module = c.modules[(offset + i) % c.modules.length]!;
            const names = NAMES[module] ?? ["Store"];
            const orders = Math.round((120 + (h % 900)) * scale);
            const gmvBDT = orders * (AVG_TICKET_BDT[module] ?? 100) * 33.46 * (0.8 + ((h >> 8) % 40) / 100);
            out.push({
              id: `${a.id}-s${i}`,
              name: `${a.name} ${names[(h >> 4) % names.length]}`,
              kind: h % 5 === 0 ? "seller" : "store",
              module,
              country: c.code,
              regionId: r.id,
              cityId: city.id,
              areaId: a.id,
              areaName: a.name,
              cityName: city.name,
              status: h % 13 === 0 ? "pending" : h % 29 === 0 ? "suspended" : "active",
              rating: 3.6 + ((h >> 3) % 14) / 10,
              gmvBDT,
              orders,
              commissionModel: h % 4 === 0 ? "subscription" : "commission",
            });
          }
        }
  }
  return out;
}

export const STORES: Store[] = buildStores();

export type Zone = {
  id: string;
  name: string;
  country: string;
  regionId?: string;
  cityIds: string[];
  deliveryCharge: number; // local currency
  chargeType: "flat" | "percent";
  cod: boolean;
  digital: boolean;
  active: boolean;
  modules: ModuleId[];
};

function buildZones(): Zone[] {
  const zones: Zone[] = [];
  for (const c of COUNTRIES) {
    for (const r of c.regions) {
      const name =
        c.code === "AE" && r.name === "Sharjah" ? "SHARJAH ZONE" : `${r.name} Zone`;
      zones.push({
        id: `z-${r.id}`,
        name,
        country: c.code,
        regionId: r.id,
        cityIds: r.cities.map((x) => x.id),
        deliveryCharge: Math.round(convert(330, "BDT", c.currency)),
        chargeType: "flat",
        cod: c.code !== "GB" && c.code !== "US",
        digital: true,
        active: c.status !== "paused",
        modules: c.modules,
      });
    }
  }
  const cumilla = COUNTRIES[0]!.regions[1]!.cities[2]!;
  zones.push({
    id: "z-paikkandi", name: "Paikkandi Zone", country: "BD", regionId: COUNTRIES[0]!.regions[1]!.id,
    cityIds: [cumilla.id], deliveryCharge: 60, chargeType: "flat", cod: true, digital: true, active: true,
    modules: ["grocery", "pharmacy"],
  });
  return zones;
}

export const SEED_ZONES: Zone[] = buildZones();

/** Zones in the same country that share a region or sit next to the given zone in rollout order. */
export function nearbyZones(zone: Zone, all: Zone[]): Zone[] {
  const peers = all.filter((z) => z.country === zone.country && z.id !== zone.id);
  const sameRegion = peers.filter((z) => z.regionId && z.regionId === zone.regionId);
  const idx = all.findIndex((z) => z.id === zone.id);
  const adjacent = peers.filter((z) => Math.abs(all.indexOf(z) - idx) === 1);
  return [...new Set([...sameRegion, ...adjacent])];
}

export function countryOf(code: string): Country | undefined {
  return COUNTRIES.find((c) => c.code === code);
}
