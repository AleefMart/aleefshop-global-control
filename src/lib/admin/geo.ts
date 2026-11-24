import type { ModuleId } from "./modules";

export type CountryStatus = "live" | "pilot" | "paused";
export type PlanTier = "starter" | "growth" | "scale";

export type Area = { id: string; name: string };
export type City = { id: string; name: string; areas: Area[] };
export type Region = { id: string; name: string; cities: City[] };

export type Country = {
  code: string;
  name: string;
  flag: string;
  region: string;
  currency: string;
  languages: string[];
  timezones: string[];
  status: CountryStatus;
  plan: PlanTier;
  /** Local name of the first admin level: Division, Emirate, Province, State... */
  level1: string;
  /** Local name of the second admin level: District, City... */
  level2: string;
  modules: ModuleId[];
  regions: Region[];
};

type RawRegion = [string, [string, string[]][]];

function build(code: string, raw: RawRegion[]): Region[] {
  const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return raw.map(([rName, cities]) => {
    const rid = `${code}-${slug(rName)}`;
    return {
      id: rid,
      name: rName,
      cities: cities.map(([cName, areas]) => {
        const cid = `${rid}-${slug(cName)}`;
        return { id: cid, name: cName, areas: areas.map((a) => ({ id: `${cid}-${slug(a)}`, name: a })) };
      }),
    };
  });
}

const ALL: ModuleId[] = [
  "grocery", "restaurant", "pharmacy", "fish-seafood", "meat", "vegetables-fruits", "ecommerce", "parcel", "delivery-rider",
  "personal-shopper", "passenger-ride", "car-rental", "services", "b2b", "buy-sell", "auction", "appointment", "booking", "digital", "library",
];

export const COUNTRIES: Country[] = [
  {
    code: "BD", name: "Bangladesh", flag: "🇧🇩", region: "South Asia", currency: "BDT",
    languages: ["bn", "en"], timezones: ["Asia/Dhaka"], status: "live", plan: "scale",
    level1: "Division", level2: "District", modules: ALL,
    regions: build("BD", [
      ["Dhaka", [["Dhaka", ["Gulshan", "Dhanmondi", "Mirpur"]], ["Gazipur", ["Tongi", "Sreepur"]]]],
      ["Chattogram", [["Chattogram", ["Agrabad", "Panchlaish"]], ["Cox's Bazar", ["Kolatoli"]], ["Cumilla", ["Paikkandi"]]]],
      ["Sylhet", [["Sylhet", ["Zindabazar", "Ambarkhana"]], ["Moulvibazar", ["Sreemangal"]]]],
      ["Rajshahi", [["Rajshahi", ["Shaheb Bazar"]], ["Bogura", ["Satmatha"]]]],
    ]),
  },
  {
    code: "AE", name: "United Arab Emirates", flag: "🇦🇪", region: "Middle East", currency: "AED",
    languages: ["ar", "en"], timezones: ["Asia/Dubai"], status: "live", plan: "scale",
    level1: "Emirate", level2: "City", modules: ["grocery", "pharmacy", "restaurant", "b2b", "ecommerce", "parcel", "digital", "delivery-rider", "services"],
    regions: build("AE", [
      ["Dubai", [["Dubai", ["Deira", "Al Barsha", "JLT"]]]],
      ["Sharjah", [["Sharjah", ["Al Nahda", "Muwaileh"]]]],
      ["Abu Dhabi", [["Abu Dhabi", ["Khalifa City", "Al Reem"]], ["Al Ain", ["Al Jimi"]]]],
    ]),
  },
  {
    code: "SA", name: "Saudi Arabia", flag: "🇸🇦", region: "Middle East", currency: "SAR",
    languages: ["ar", "en"], timezones: ["Asia/Riyadh"], status: "live", plan: "scale",
    level1: "Province", level2: "City", modules: ["grocery", "pharmacy", "restaurant", "b2b", "ecommerce", "parcel", "fish-seafood", "meat", "vegetables-fruits"],
    regions: build("SA", [
      ["Riyadh", [["Riyadh", ["Olaya", "Al Malaz"]]]],
      ["Makkah", [["Jeddah", ["Al Rawdah", "Al Hamra"]], ["Makkah", ["Al Aziziyah"]]]],
      ["Eastern Province", [["Dammam", ["Al Faisaliyah"]]]],
    ]),
  },
  {
    code: "IN", name: "India", flag: "🇮🇳", region: "South Asia", currency: "INR",
    languages: ["hi", "en"], timezones: ["Asia/Kolkata", "Asia/Calcutta"], status: "live", plan: "growth",
    level1: "State", level2: "City", modules: ["grocery", "pharmacy", "restaurant", "ecommerce", "digital", "delivery-rider", "services"],
    regions: build("IN", [
      ["Maharashtra", [["Mumbai", ["Andheri", "Bandra"]], ["Pune", ["Kothrud"]]]],
      ["Karnataka", [["Bengaluru", ["Indiranagar", "Whitefield"]]]],
      ["Delhi", [["New Delhi", ["Saket", "Karol Bagh"]]]],
    ]),
  },
  {
    code: "PK", name: "Pakistan", flag: "🇵🇰", region: "South Asia", currency: "PKR",
    languages: ["ur", "en"], timezones: ["Asia/Karachi"], status: "live", plan: "starter",
    level1: "Province", level2: "City", modules: ["grocery", "restaurant", "ecommerce"],
    regions: build("PK", [
      ["Punjab", [["Lahore", ["Gulberg", "DHA"]], ["Rawalpindi", ["Saddar"]]]],
      ["Sindh", [["Karachi", ["Clifton", "Gulshan-e-Iqbal"]]]],
    ]),
  },
  {
    code: "MY", name: "Malaysia", flag: "🇲🇾", region: "Southeast Asia", currency: "MYR",
    languages: ["ms", "en"], timezones: ["Asia/Kuala_Lumpur"], status: "live", plan: "growth",
    level1: "State", level2: "City", modules: ["grocery", "pharmacy", "restaurant", "ecommerce", "fish-seafood", "meat", "vegetables-fruits"],
    regions: build("MY", [
      ["Selangor", [["Shah Alam", ["Section 7"]], ["Petaling Jaya", ["SS2"]]]],
      ["Kuala Lumpur", [["Kuala Lumpur", ["Bukit Bintang", "Bangsar"]]]],
    ]),
  },
  {
    code: "QA", name: "Qatar", flag: "🇶🇦", region: "Middle East", currency: "QAR",
    languages: ["ar", "en"], timezones: ["Asia/Qatar"], status: "live", plan: "growth",
    level1: "Municipality", level2: "City", modules: ["grocery", "restaurant", "ecommerce", "parcel"],
    regions: build("QA", [["Doha", [["Doha", ["West Bay", "Al Sadd"]]]], ["Al Rayyan", [["Al Rayyan", ["Muaither"]]]]]),
  },
  {
    code: "OM", name: "Oman", flag: "🇴🇲", region: "Middle East", currency: "OMR",
    languages: ["ar", "en"], timezones: ["Asia/Muscat"], status: "pilot", plan: "starter",
    level1: "Governorate", level2: "Wilayat", modules: ["grocery", "b2b"],
    regions: build("OM", [["Muscat", [["Muscat", ["Ruwi", "Al Khuwair"]]]]]),
  },
  {
    code: "KW", name: "Kuwait", flag: "🇰🇼", region: "Middle East", currency: "KWD",
    languages: ["ar", "en"], timezones: ["Asia/Kuwait"], status: "live", plan: "growth",
    level1: "Governorate", level2: "City", modules: ["grocery", "restaurant", "pharmacy", "ecommerce"],
    regions: build("KW", [["Capital", [["Kuwait City", ["Sharq"]]]], ["Hawalli", [["Hawalli", ["Salmiya"]]]]]),
  },
  {
    code: "GB", name: "United Kingdom", flag: "🇬🇧", region: "Europe", currency: "GBP",
    languages: ["en", "bn"], timezones: ["Europe/London"], status: "live", plan: "growth",
    level1: "Nation", level2: "City", modules: ["grocery", "restaurant", "ecommerce", "fish-seafood", "meat", "vegetables-fruits"],
    regions: build("GB", [["England", [["London", ["Camden", "Whitechapel", "Croydon"]], ["Manchester", ["Ancoats"]]]]]),
  },
  {
    code: "US", name: "United States", flag: "🇺🇸", region: "North America", currency: "USD",
    languages: ["en"], timezones: ["America/New_York", "America/Chicago", "America/Los_Angeles"], status: "pilot", plan: "starter",
    level1: "State", level2: "City", modules: ["grocery", "ecommerce", "digital", "delivery-rider", "services"],
    regions: build("US", [["New York", [["New York City", ["Queens", "Brooklyn"]]]], ["Texas", [["Houston", ["Sugar Land"]]]]]),
  },
  {
    code: "SG", name: "Singapore", flag: "🇸🇬", region: "Southeast Asia", currency: "SGD",
    languages: ["en", "ms"], timezones: ["Asia/Singapore"], status: "paused", plan: "starter",
    level1: "Region", level2: "Planning area", modules: ["grocery", "ecommerce"],
    regions: build("SG", [["Central", [["Singapore", ["Orchard", "Geylang"]]]]]),
  },
];

export function getCountry(code: string | null | undefined): Country | undefined {
  return COUNTRIES.find((c) => c.code === code);
}

export function findRegion(id: string) {
  for (const c of COUNTRIES) for (const r of c.regions) if (r.id === id) return { country: c, region: r };
  return undefined;
}
export function findCity(id: string) {
  for (const c of COUNTRIES)
    for (const r of c.regions) for (const ci of r.cities) if (ci.id === id) return { country: c, region: r, city: ci };
  return undefined;
}

/** Guess the visitor's market from the browser time zone. */
export function countryFromTimezone(tz: string | undefined): Country | undefined {
  if (!tz) return undefined;
  return COUNTRIES.find((c) => c.timezones.includes(tz));
}
