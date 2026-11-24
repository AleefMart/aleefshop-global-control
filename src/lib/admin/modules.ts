/** Business module id. Built-in engines below; Master Admin can create more at runtime. */
export type ModuleId = string;

export type Feature = { id: string; name: string; desc: string };
export type CapabilityGroup = { id: string; name: string; features: Feature[] };

export type BusinessModule = {
  id: ModuleId;
  name: string;
  short: string;
  icon: string; // lucide icon key, resolved in ModuleIcon
  colorVar: string; // css var name
  tagline: string;
  groups: CapabilityGroup[];
  /** Store categories under this module (e.g. Grocery → Supermarket, Hypermarket). */
  categories: string[];
  custom?: boolean;
};

const f = (id: string, name: string, desc: string): Feature => ({ id, name, desc });
const g = (id: string, name: string, features: Feature[]): CapabilityGroup => ({ id, name, features });

/** Shared by every ERP engine — appended to each module's sidebar. */
export const COMMON_GROUP: CapabilityGroup = {
  id: "common",
  name: "Common engine",
  features: [
    f("module-settings", "Module settings", "Enable, editable and visibility switches for this engine"),
    f("commission-fees", "Commission & fees", "Commission plans, platform fees and subscription packages"),
    f("tax-rules", "Tax rules", "VAT / GST profiles resolved by country and zone"),
    f("module-reports", "Module reports", "Sales, settlement and activity reports for this engine"),
  ],
};

const FRESH = (p: string) => g(`${p}-fresh`, "Freshness & cold chain", [
  f(`${p}-batch`, "Batch, catch & expiry", "Batch / catch date with FEFO picking"),
  f(`${p}-cold`, "Cold-chain log", "Temperature checks from receiving to delivery"),
  f(`${p}-markdown`, "Perishable markdown", "Auto price drop before expiry"),
]);
const MARINATION = (p: string) => g(`${p}-prep`, "Cutting & marination", [
  f(`${p}-cuts`, "Cut & weight options", "Whole, curry cut, fillet with weight-based price"),
  f(`${p}-marinade`, "Marination recipes", "Recipe master, spice mix and prep yield"),
  f(`${p}-prep-queue`, "Prep queue", "Order-wise cutting and marination tickets"),
]);
const RIDE = (p: string, what: string) => g(`${p}-dispatch`, "Dispatch & fleet", [
  f(`${p}-dispatch`, "Live dispatch", `Auto-assign the nearest ${what} by zone`),
  f(`${p}-fare`, "Fare & surge rules", "Base + per-km + per-minute fare with surge by zone"),
  f(`${p}-kyc`, "Driver KYC & documents", "Licence, vehicle papers and expiry alerts"),
  f(`${p}-payout`, "Driver payouts", "Daily earnings, COD cash collection and settlement"),
]);
const SLOTS = (p: string, what: string) => g(`${p}-slots`, "Schedule & slots", [
  f(`${p}-calendar`, "Calendar & slots", `Availability calendar for ${what}`),
  f(`${p}-deposit`, "Deposit & cancellation", "Advance deposit, no-show and refund rules"),
  f(`${p}-reminders`, "Reminders", "SMS / push reminders before the slot"),
]);

const BUILTIN: BusinessModule[] = [
  { id: "grocery", name: "Grocery ERP (Super Markets)", short: "Grocery", icon: "basket", colorVar: "--mod-grocery",
    tagline: "Dual POS, fresh inventory and daily shopping rewards",
    categories: ["Small grocery", "Supermarket", "Hypermarket", "Stationery", "Convenience store", "Organic store"],
    groups: [
      g("pos", "POS & Retail", [
        f("dual-pos", "Dual POS counter", "Unified counter + online POS with register sessions"),
        f("scale-billing", "Barcode & scale billing", "Weighted items, PLU codes and label printing"),
        f("hold-cart", "Hold & recall cart", "Park baskets at the counter and recall later"),
      ]),
      g("fresh", "Inventory & Freshness", [
        f("batch-expiry", "Batch & expiry", "FEFO picking with product batches"),
        f("markdown", "Perishable markdown", "Auto price drop before expiry"),
        f("stock-transfer", "Warehouse stock transfer", "Move stock between warehouses and stores"),
      ]),
      g("procure", "Procurement", [
        f("purchase-orders", "Supplier PO", "Purchase orders with approval flow"),
        f("grn", "GRN receiving", "Goods received notes against POs"),
        f("purchase-returns", "Purchase returns", "Return damaged or expired goods to suppliers"),
      ]),
      g("loyalty", "Customer & Loyalty", [
        f("daily-points", "Daily shopping points", "10-grade shopping reward distribution"),
        f("subscription-basket", "Subscription baskets", "Weekly or monthly repeat grocery orders"),
        f("flash-sales", "Flash sales", "Time-boxed deals per zone"),
      ]),
    ] },
  { id: "restaurant", name: "Food / Restaurant ERP", short: "Food", icon: "utensils", colorVar: "--mod-restaurant",
    tagline: "Tables, kitchen tickets, recipes and food aggregators",
    categories: ["Restaurant", "Cafe", "Bakery", "Grill shop", "Juice shop", "Cloud kitchen", "Sweets & dessert", "Home chef"],
    groups: [
      g("foh", "Front of house", [
        f("table-mgmt", "Table & floor plan", "Tables, reservations and waiter assignment"),
        f("qr-menu", "QR menu ordering", "Dine-in ordering from table QR"),
        f("split-bill", "Split bill", "Split by item, seat or amount"),
      ]),
      g("menu", "Menu & recipes", [
        f("recipe-costing", "Recipe costing", "Ingredient-level food cost"),
        f("modifiers", "Add-ons & modifiers", "Variants, add-ons and combos"),
        f("menu-schedule", "Menu schedule", "Breakfast, lunch and dinner menus"),
      ]),
      g("kitchen", "Kitchen production", [
        f("kot", "Kitchen order tickets", "KOT routing per station"),
        f("kds", "Kitchen display", "Live prep screen with timers"),
        f("vat-mode", "VAT inclusive / exclusive", "Restaurant VAT mode per country"),
      ]),
      g("delivery", "Delivery & aggregators", [
        f("aggregator", "Aggregator sync", "Menu and order sync with food apps"),
        f("prep-eta", "Prep time ETA", "Rider pickup ETA from kitchen load"),
      ]),
    ] },
  { id: "pharmacy", name: "Pharmacy ERP", short: "Pharmacy", icon: "pill", colorVar: "--mod-pharmacy",
    tagline: "Prescriptions, generics and compliance registers",
    categories: ["Retail pharmacy", "Hospital pharmacy", "Medical equipment", "Herbal / Unani", "Veterinary pharmacy"],
    groups: [
      g("dispense", "Dispensing", [
        f("prescriptions", "Prescription verify", "Upload, pharmacist review and approval"),
        f("generic-sub", "Generic substitution", "Suggest generic equivalents by molecule"),
        f("controlled-register", "Controlled drug register", "Schedule drug logbook"),
      ]),
      g("catalog", "Medicine catalog", [
        f("generic-names", "Generic names", "Molecule master and brand mapping"),
        f("medicine-forms", "Medicine forms", "Tablet, syrup, injection and more"),
        f("allergy-check", "Allergy & interaction", "Warn on known allergies"),
      ]),
      g("compliance", "Compliance", [
        f("licence", "Licence & pharmacist", "Licence expiry and pharmacist on duty"),
        f("batch-recall", "Batch recall", "Trace and recall a batch across stores"),
      ]),
    ] },
  { id: "fish-seafood", name: "Fish, Seafood & Marination ERP", short: "Seafood", icon: "fish", colorVar: "--mod-seafood",
    tagline: "Catch-date freshness, cutting options and marinated seafood",
    categories: ["Fresh fish shop", "Seafood market", "Dry fish", "Frozen seafood", "Marinated seafood"],
    groups: [FRESH("sea"), MARINATION("sea"), g("sea-source", "Sourcing", [
      f("sea-auction", "Landing / auction buying", "Buy from fish landing centres with daily rates"),
      f("sea-daily-rate", "Daily rate board", "Per-kg price board updated every morning"),
    ])] },
  { id: "meat", name: "Meat & Marination ERP", short: "Meat", icon: "beef", colorVar: "--mod-meat",
    tagline: "Halal sourcing, cuts by weight and ready-to-cook marination",
    categories: ["Butcher shop", "Poultry shop", "Mutton & beef", "Frozen meat", "Marinated / ready-to-cook"],
    groups: [FRESH("meat"), MARINATION("meat"), g("meat-source", "Sourcing & compliance", [
      f("meat-halal", "Halal certificate", "Supplier halal and slaughter certificates"),
      f("meat-live-weight", "Live-to-dressed yield", "Track yield from live weight to sellable cuts"),
    ])] },
  { id: "vegetables-fruits", name: "Vegetables & Fruits ERP", short: "Veg & Fruits", icon: "apple", colorVar: "--mod-veg",
    tagline: "Farm-to-door produce with grading and daily price",
    categories: ["Vegetable shop", "Fruit shop", "Organic farm", "Wholesale mandi", "Dry fruits"],
    groups: [FRESH("veg"), g("veg-grade", "Grading & farm", [
      f("veg-grading", "Quality grading", "A/B/C grade with separate prices"),
      f("veg-farmers", "Farmer sourcing", "Farmer ledger and direct purchase"),
      f("veg-wastage", "Wastage tracking", "Daily spoilage write-off"),
    ])] },
  { id: "ecommerce", name: "Ecommerce Shopping ERP", short: "Ecommerce", icon: "store", colorVar: "--mod-ecommerce",
    tagline: "Multi-vendor catalog, orders and marketplace growth",
    categories: ["Fashion & lifestyle", "Electronics & gadgets", "Home & living", "Beauty & cosmetics", "Kids & toys", "Sports"],
    groups: [
      g("storefront", "Storefront", [
        f("catalog", "Catalog & variants", "Products with size, color and variant stock"),
        f("cms", "Store pages & banners", "Vendor storefront builder"),
      ]),
      g("orders", "Orders & fulfilment", [
        f("order-flow", "Order workflow", "Pending → packed → shipped → delivered"),
        f("returns", "Returns & refunds", "Return requests and refund to wallet"),
      ]),
      g("marketplace", "Marketplace", [
        f("vendor-onboarding", "Vendor onboarding", "KYC and store approval"),
        f("settlement", "Vendor settlement", "Commission deduction and payouts"),
      ]),
      g("growth", "Growth", [
        f("coupons", "Coupons & campaigns", "Coupons, flash sale and cashback"),
        f("reviews", "Ratings & reviews", "Product and store reviews"),
      ]),
    ] },
  { id: "parcel", name: "Parcel & Courier ERP", short: "Parcel", icon: "truck", colorVar: "--mod-parcel",
    tagline: "Bookings, hubs, weight pricing and COD settlement",
    categories: ["Local courier", "Intercity courier", "International cargo", "Same-day delivery", "Document courier"],
    groups: [
      g("booking", "Booking", [
        f("parcel-booking", "Parcel booking", "Pickup request with weight and size"),
        f("weight-pricing", "Weight-based charge", "Base charge + per-kg + COD fee"),
      ]),
      g("network", "Network", [
        f("hubs", "Hubs & branches", "Hub, branch and route master"),
        f("tracking", "Tracking", "Scan events and live tracking"),
      ]),
      g("settlement", "Settlement", [
        f("cod-settlement", "COD settlement", "Collect COD and pay merchants"),
      ]),
    ] },
  { id: "delivery-rider", name: "Delivery Rider ERP", short: "Rider", icon: "bike", colorVar: "--mod-rider",
    tagline: "Rider fleet for food, grocery and parcel drops",
    categories: ["Bicycle rider", "Motorbike rider", "Van delivery", "Freelance rider"],
    groups: [RIDE("rider", "rider"), g("rider-perf", "Performance", [
      f("rider-shifts", "Shifts & attendance", "Shift booking and check-in by zone"),
      f("rider-rating", "Rating & incentives", "Per-drop bonus and rating-based incentives"),
    ])] },
  { id: "personal-shopper", name: "Personal Shopper ERP", short: "Shopper", icon: "shopping-bag", colorVar: "--mod-shopper",
    tagline: "Buy-for-me orders from any shop with receipt proof",
    categories: ["Grocery shopper", "Market errand", "Gift shopper", "Cross-border shopper"],
    groups: [g("shopper-orders", "Shopping requests", [
      f("shopper-list", "Shopping list orders", "Customer list with budget and substitutions"),
      f("shopper-receipt", "Receipt proof", "Photo receipt and actual-price reconciliation"),
      f("shopper-fee", "Service fee rules", "Fee by basket size, distance and urgency"),
    ]), RIDE("shopper", "shopper")] },
  { id: "passenger-ride", name: "Passenger Ride ERP", short: "Ride", icon: "car", colorVar: "--mod-ride",
    tagline: "Bike, car and CNG rides with zone-based fares",
    categories: ["Bike ride", "Car ride", "CNG / Auto", "Premium car", "Airport transfer"],
    groups: [RIDE("ride", "driver"), g("ride-safety", "Safety", [
      f("ride-sos", "SOS & trip share", "Emergency button and live trip sharing"),
      f("ride-promo", "Ride promos", "First-ride and zone promos"),
    ])] },
  { id: "car-rental", name: "Car Rental ERP", short: "Car Rental", icon: "key", colorVar: "--mod-rental",
    tagline: "Fleet, hourly/daily rental and damage deposit",
    categories: ["Self-drive", "With driver", "Wedding car", "Microbus / Hiace", "Truck & pickup"],
    groups: [SLOTS("rental", "vehicles"), g("rental-fleet", "Fleet", [
      f("rental-fleet", "Vehicle fleet", "Vehicles, papers, service schedule"),
      f("rental-damage", "Damage & deposit", "Check-out/in photos and deposit deduction"),
      f("rental-mileage", "Mileage pricing", "Hourly, daily and per-km plans"),
    ])] },
  { id: "services", name: "Services Provider ERP", short: "Services", icon: "wrench", colorVar: "--mod-services",
    tagline: "Home services, technicians and job cards",
    categories: ["Home cleaning", "Electrician", "Plumber", "AC repair", "Beauty at home", "Pest control"],
    groups: [SLOTS("svc", "service providers"), g("svc-jobs", "Jobs", [
      f("svc-jobcard", "Job cards", "Quote, job card and completion sign-off"),
      f("svc-providers", "Provider verification", "Skills, NID and background check"),
      f("svc-materials", "Materials billing", "Parts used added to the final bill"),
    ])] },
  { id: "b2b", name: "B2B Wholesale ERP", short: "B2B", icon: "factory", colorVar: "--mod-b2b",
    tagline: "Wholesale price tiers, credit and distribution",
    categories: ["Wholesaler", "Distributor", "Manufacturer", "Importer", "Dealer"],
    groups: [
      g("trade", "Wholesale trade", [
        f("tier-pricing", "Tier pricing", "MOQ and slab-wise prices"),
        f("rfq", "RFQ & quotation", "Request for quote and negotiation"),
      ]),
      g("credit", "Credit & accounts", [
        f("credit-limit", "Credit limit", "Customer credit limit and ageing"),
        f("invoices", "Credit invoices", "Due tracking and statements"),
      ]),
      g("distribution", "Distribution", [
        f("routes", "Sales routes", "Route-wise retailer visits"),
      ]),
    ] },
  { id: "buy-sell", name: "Buy & Sell ERP", short: "Buy & Sell", icon: "repeat", colorVar: "--mod-buysell",
    tagline: "Classified listings for new and used goods",
    categories: ["Used mobiles", "Vehicles", "Property", "Furniture", "Jobs", "Pets"],
    groups: [g("bs-listing", "Listings", [
      f("bs-post", "Post ad", "Ad posting with photos and condition"),
      f("bs-boost", "Ad boost & featured", "Paid boost by zone and category"),
      f("bs-chat", "Buyer–seller chat", "In-app chat with offer"),
      f("bs-moderation", "Ad moderation", "Approve, reject and report spam"),
    ])] },
  { id: "auction", name: "Auction ERP", short: "Auction", icon: "gavel", colorVar: "--mod-auction",
    tagline: "Timed and live auctions with bid deposits",
    categories: ["Livestock / Qurbani", "Vehicles", "Antiques & art", "Surplus stock", "Property"],
    groups: [g("auc-lots", "Lots & bidding", [
      f("auc-lots", "Lots & reserve price", "Lot catalog with reserve and start price"),
      f("auc-bidding", "Live & timed bidding", "Bid increments, auto-bid and anti-sniping"),
      f("auc-deposit", "Bid deposit", "Refundable deposit before bidding"),
      f("auc-settle", "Winner settlement", "Invoice winner and release deposits"),
    ])] },
  { id: "appointment", name: "Appointment ERP", short: "Appointment", icon: "calendar-clock", colorVar: "--mod-appointment",
    tagline: "Doctors, salons and consultants by time slot",
    categories: ["Doctor / clinic", "Salon & spa", "Consultant", "Lawyer", "Tutor", "Diagnostic lab"],
    groups: [SLOTS("appt", "practitioners"), g("appt-records", "Records", [
      f("appt-queue", "Queue & token", "Walk-in token and live queue"),
      f("appt-records", "Visit records", "Notes, prescriptions and follow-ups"),
      f("appt-tele", "Video consultation", "Online consultation link"),
    ])] },
  { id: "booking", name: "Booking ERP", short: "Booking", icon: "ticket", colorVar: "--mod-booking",
    tagline: "Hotels, events, tickets and venues",
    categories: ["Hotel & resort", "Event hall", "Bus / launch ticket", "Tour package", "Sports turf"],
    groups: [SLOTS("book", "rooms, seats and venues"), g("book-inventory", "Inventory", [
      f("book-rooms", "Rooms & seats", "Room types, seat maps and capacity"),
      f("book-rates", "Seasonal rates", "Weekend, season and holiday pricing"),
      f("book-checkin", "Check-in / e-ticket", "QR e-ticket and check-in scan"),
    ])] },
  { id: "digital", name: "Digital Products ERP", short: "Digital", icon: "download", colorVar: "--mod-digital",
    tagline: "Instant delivery of codes, files and subscriptions",
    categories: ["Gift cards & top-up", "Software licence", "E-books & courses", "Game credits", "Templates"],
    groups: [g("dig-delivery", "Delivery", [
      f("dig-keys", "Key / code inventory", "Upload codes, auto-deliver on payment"),
      f("dig-files", "Secure downloads", "Expiring download links and limits"),
      f("dig-subs", "Recurring subscriptions", "Monthly digital plans"),
      f("dig-fraud", "Fraud check", "Velocity and card-risk checks before delivery"),
    ])] },
  { id: "library", name: "Library / Book Shop ERP", short: "Books", icon: "book", colorVar: "--mod-library",
    tagline: "Book catalog, ISBN, lending and pre-orders",
    categories: ["Book shop", "Library", "Academic books", "Islamic books", "Used books"],
    groups: [g("lib-catalog", "Catalog", [
      f("lib-isbn", "ISBN catalog", "Author, publisher, edition and ISBN lookup"),
      f("lib-preorder", "Pre-orders", "Upcoming titles with pre-order"),
    ]), g("lib-lending", "Lending", [
      f("lib-members", "Members", "Membership cards and plans"),
      f("lib-issue", "Issue & return", "Due dates and late fines"),
    ])] },
];

/** Live registry: built-ins plus Master-Admin-created modules (see syncModuleRegistry). */
export const MODULES: BusinessModule[] = BUILTIN.map((m) => ({ ...m }));
export const BUILTIN_MODULE_IDS = BUILTIN.map((m) => m.id);

export type CustomModuleInput = {
  name: string;
  short?: string;
  tagline?: string;
  templateId?: string | null;
  categories: string[];
};

export function slugify(s: string): string {
  return s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

export function cleanCategories(list: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of list) {
    const c = raw.trim();
    if (c && !seen.has(c.toLowerCase())) { seen.add(c.toLowerCase()); out.push(c); }
  }
  return out;
}

/** New module copies the capability groups of a template engine (or none); ERP core + common are always added. */
export function buildCustomModule(input: CustomModuleInput, existingIds: string[]): BusinessModule {
  const base = slugify(input.name) || "module";
  let id = base;
  for (let i = 2; existingIds.includes(id); i++) id = `${base}-${i}`;
  const tpl = BUILTIN.find((m) => m.id === input.templateId);
  return {
    id, name: input.name.trim(), short: (input.short?.trim() || input.name.trim()).slice(0, 14),
    icon: tpl?.icon ?? "store", colorVar: tpl?.colorVar ?? "--mod-custom",
    tagline: input.tagline?.trim() || (tpl ? `Built on ${tpl.short} engine` : "Custom business engine"),
    groups: tpl ? structuredClone(tpl.groups) : [],
    categories: cleanCategories(input.categories), custom: true,
  };
}

/** Rebuild the live registry from built-ins + custom modules + extra categories, without mutating BUILTIN. */
export function syncModuleRegistry(custom: BusinessModule[], extraCategories: Record<string, string[]>) {
  const next = [...BUILTIN, ...custom].map((m) => ({
    ...m, categories: cleanCategories([...m.categories, ...(extraCategories[m.id] ?? [])]),
  }));
  MODULES.splice(0, MODULES.length, ...next);
}

export function getModule(id: string | null | undefined): BusinessModule | undefined {
  return MODULES.find((m) => m.id === id);
}

/**
 * Store ERP core merged from the `mostofa-Adnan` Laravel branch
 * (app/Http/Controllers/StorePanel/*). Shared by every engine.
 */
export const ERP_CORE_GROUPS: CapabilityGroup[] = [
  { id: "erp-sales", name: "Sales & POS", features: [
    f("pos-register", "POS register", "Open/close register sessions (PosRegisterController)"),
    f("sales", "Sales & invoices", "Sale, delivery and quick price (SaleController)"),
    f("sale-returns", "Sale returns", "POS and sale returns (SaleReturnController)"),
    f("online-orders", "Online orders", "Ecommerce orders, shipments, delivery assignment"),
    f("barcode-labels", "Barcode labels", "Barcode and label printing"),
  ]},
  { id: "erp-inventory", name: "Inventory", features: [
    f("warehouses", "Warehouses", "Warehouse master (Inventory/WarehouseController)"),
    f("stock-transfers", "Stock transfers", "Transfer between warehouses"),
    f("opening-stock", "Opening stock", "Opening balances per product"),
    f("stock-adjustment", "Stock adjustment", "Damage, loss and count corrections"),
    f("products-master", "Products, units & brands", "Products, units, brands, attributes, bundles"),
  ]},
  { id: "erp-purchase", name: "Purchase & suppliers", features: [
    f("purchases", "Purchases & purchase POS", "Purchases with GRN receiving"),
    f("purchase-return", "Purchase returns", "Return goods to suppliers"),
    f("suppliers", "Suppliers & payments", "Supplier ledger, payments, statements"),
  ]},
  { id: "erp-customers", name: "Customers", features: [
    f("customers", "Customers & payments", "Customer ledger, payments, statements"),
    f("store-points", "Store point wallet", "Store-level point wallet"),
  ]},
  { id: "erp-accounts", name: "Accounting", features: [
    f("chart-accounts", "Chart of accounts", "Accounts and cash accounts"),
    f("journals", "Journals", "Accounting journal entries"),
    f("expenses", "Expenses & types", "Expense entries and categories"),
    f("balance-sheet", "Balance sheet", "Balance sheet and closing report"),
    f("vat-settings", "VAT settings", "Store VAT configuration"),
  ]},
  { id: "erp-hr", name: "HR & payroll", features: [
    f("staff", "Staff & designations", "Employees and designations"),
    f("salary-sheet", "Salary sheets & payments", "Payroll runs and salary payments"),
    f("staff-advance", "Staff advances", "Advance salary tracking"),
  ]},
  { id: "erp-logistics", name: "Courier & fleet", features: [
    f("courier-shipments", "Courier shipments", "Courier services, branches, cargo, deliveries"),
    f("vehicles", "Vehicles", "Fleet vehicles"),
    f("delivery-men", "Delivery men", "Store riders"),
  ]},
  { id: "erp-reports", name: "ERP reports", features: [
    f("profit-report", "Profit reports", "Profit, customer profit, rapid report"),
    f("stock-report", "Stock & asset value", "Stock and asset value reports"),
    f("finance-reports", "Income, expense & purchase", "Income, expense, purchase, sales reports"),
    f("staff-salary-report", "Staff & salary reports", "Staff and salary reports"),
    f("activity-log", "Activity log", "Store user activity log"),
  ]},
];

export function allGroups(m: BusinessModule): CapabilityGroup[] {
  return [...m.groups, ...ERP_CORE_GROUPS, COMMON_GROUP];
}

export function findFeature(m: BusinessModule, featureId: string) {
  for (const g of allGroups(m)) {
    const feat = g.features.find((x) => x.id === featureId);
    if (feat) return { group: g, feature: feat };
  }
  return undefined;
}
