export type ModuleId =
  | "grocery"
  | "pharmacy"
  | "restaurant"
  | "b2b"
  | "ecommerce"
  | "parcel"
  | "fashion"
  | "electronics";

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
};

const f = (id: string, name: string, desc: string): Feature => ({ id, name, desc });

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

export const MODULES: BusinessModule[] = [
  {
    id: "grocery", name: "Grocery ERP", short: "Grocery", icon: "basket", colorVar: "--mod-grocery",
    tagline: "Dual POS, fresh inventory and daily shopping rewards",
    groups: [
      { id: "pos", name: "POS & Retail", features: [
        f("dual-pos", "Dual POS counter", "Unified counter + online POS with register sessions"),
        f("scale-billing", "Barcode & scale billing", "Weighted items, PLU codes and label printing"),
        f("hold-cart", "Hold & recall cart", "Park baskets at the counter and recall later"),
      ]},
      { id: "fresh", name: "Inventory & Freshness", features: [
        f("batch-expiry", "Batch & expiry", "FEFO picking with product batches"),
        f("markdown", "Perishable markdown", "Auto price drop before expiry"),
        f("stock-transfer", "Warehouse stock transfer", "Move stock between warehouses and stores"),
      ]},
      { id: "procure", name: "Procurement", features: [
        f("purchase-orders", "Supplier PO", "Purchase orders with approval flow"),
        f("grn", "GRN receiving", "Goods received notes against POs"),
        f("purchase-returns", "Purchase returns", "Return damaged or expired goods to suppliers"),
      ]},
      { id: "loyalty", name: "Customer & Loyalty", features: [
        f("daily-points", "Daily shopping points", "10-grade shopping reward distribution"),
        f("subscription-basket", "Subscription baskets", "Weekly or monthly repeat grocery orders"),
        f("flash-sales", "Flash sales", "Time-boxed deals per zone"),
      ]},
    ],
  },
  {
    id: "pharmacy", name: "Pharmacy ERP", short: "Pharmacy", icon: "pill", colorVar: "--mod-pharmacy",
    tagline: "Prescriptions, generics and compliance registers",
    groups: [
      { id: "dispense", name: "Dispensing", features: [
        f("prescriptions", "Prescription verify", "Upload, pharmacist review and approval"),
        f("generic-sub", "Generic substitution", "Suggest generic equivalents by molecule"),
        f("controlled-register", "Controlled drug register", "Schedule drug logbook"),
      ]},
      { id: "catalog", name: "Medicine catalog", features: [
        f("generic-names", "Generic names", "Molecule master and brand mapping"),
        f("medicine-forms", "Medicine forms", "Tablet, syrup, injection and more"),
        f("allergy-check", "Allergy & interaction", "Warn on known allergies"),
      ]},
      { id: "compliance", name: "Compliance", features: [
        f("licence", "Licence & pharmacist", "Licence expiry and pharmacist on duty"),
        f("batch-recall", "Batch recall", "Block and recall faulty batches"),
        f("cold-chain", "Cold-chain log", "Temperature log for sensitive stock"),
      ]},
      { id: "care", name: "Patient care", features: [
        f("refill", "Refill reminders", "Automatic chronic medicine reminders"),
        f("pharmacy-holds", "Pharmacy holds", "Reserve medicine for pick-up"),
        f("pharmacy-pos", "Pharmacy POS", "Dedicated pharmacy counter (PharmacyPosController)"),
      ]},
    ],
  },
  {
    id: "restaurant", name: "Restaurant ERP", short: "Restaurant", icon: "utensils", colorVar: "--mod-restaurant",
    tagline: "Tables, kitchen display and recipe costing",
    groups: [
      { id: "foh", name: "Front of house", features: [
        f("tables", "Table management", "Floor plan, reservations and table status"),
        f("qr-menu", "QR menu ordering", "Dine-in ordering from the table"),
        f("kds", "Kitchen display (KOT)", "Kitchen order tickets by station"),
      ]},
      { id: "menu", name: "Menu & recipes", features: [
        f("menu-variations", "Menu variations", "Sizes, add-ons and combos"),
        f("recipe-costing", "Recipe costing", "Ingredient cost and margin per dish"),
        f("allergens", "Allergen tags", "Allergy labels per menu item"),
      ]},
      { id: "kitchen", name: "Kitchen production", features: [
        f("production", "Production planning", "Batch prep and production runs"),
        f("wastage", "Wastage log", "Track spoiled and returned food"),
        f("restaurant-pos", "Restaurant POS & orders", "Restaurant POS, orders, menu (ResturentPosController)"),
        f("production-report", "Production & restaurant reports", "Kitchen production and restaurant reports"),
      ]},
      { id: "delivery", name: "Delivery & aggregators", features: [
        f("time-slots", "Delivery time slots", "Prep and delivery windows"),
        f("aggregator", "Aggregator sync", "Sync menus with external apps"),
      ]},
    ],
  },
  {
    id: "b2b", name: "B2B Wholesale ERP", short: "B2B", icon: "factory", colorVar: "--mod-b2b",
    tagline: "Tier pricing, credit limits and route sales",
    groups: [
      { id: "trade", name: "Wholesale trade", features: [
        f("tier-pricing", "Tier pricing", "Price breaks by quantity and buyer group"),
        f("moq", "MOQ & carton rules", "Minimum order and pack sizes"),
        f("rfq", "Bulk quotations (RFQ)", "Request and approve quotations"),
      ]},
      { id: "credit", name: "Credit & accounts", features: [
        f("credit-limit", "Credit limit", "Buyer credit lines and terms"),
        f("payment-allocation", "Payment allocations", "Allocate receipts to invoices"),
        f("invoice-sequence", "Invoice sequences", "Country-compliant numbering"),
      ]},
      { id: "distribution", name: "Distribution", features: [
        f("route-sales", "Route sales", "Field sales routes and beats"),
        f("dispatch", "Warehouse dispatch", "Pick, pack and dispatch bulk orders"),
      ]},
      { id: "partners", name: "Partners", features: [
        f("supplier-profiles", "Supplier profiles", "Supplier KYC and ratings"),
        f("dealer-onboarding", "Dealer onboarding", "Dealer and distributor sign-up"),
      ]},
    ],
  },
  {
    id: "ecommerce", name: "Multi-vendor Ecommerce", short: "Ecommerce", icon: "store", colorVar: "--mod-ecommerce",
    tagline: "Marketplace storefronts, vendors and payouts",
    groups: [
      { id: "storefront", name: "Storefront", features: [
        f("variants", "Product variants", "Size, colour and option matrix"),
        f("bundles", "Product bundles", "Bundle offers across items"),
        f("banners", "Banners & campaigns", "Module-wise banners per zone"),
      ]},
      { id: "orders", name: "Orders & fulfilment", features: [
        f("shipments", "Shipments", "Carrier booking and labels"),
        f("refunds", "Refunds & returns", "Return reasons and refund approvals"),
        f("order-status", "Order status tracking", "Status history timeline"),
      ]},
      { id: "marketplace", name: "Marketplace", features: [
        f("vendor-onboarding", "Vendor onboarding", "Seller KYC and approval"),
        f("commission-plans", "Commission plans", "Commission or subscription per seller"),
        f("vendor-payouts", "Vendor payouts", "Disbursements and withdrawals"),
      ]},
      { id: "growth", name: "Growth", features: [
        f("coupons", "Coupons", "Coupons by country, zone and store"),
        f("affiliate", "Affiliate links", "Affiliate tracking and payouts"),
        f("wishlists", "Wishlists", "Customer wishlists and alerts"),
      ]},
    ],
  },
  {
    id: "parcel", name: "Parcel & Courier", short: "Parcel", icon: "truck", colorVar: "--mod-parcel",
    tagline: "Bookings, branches, cargo and COD remittance",
    groups: [
      { id: "booking", name: "Booking", features: [
        f("parcel-categories", "Parcel categories", "Size, weight and type pricing"),
        f("pickup", "Pickup scheduling", "Pickup slots and riders"),
        f("instructions", "Delivery instructions", "Handling and drop-off notes"),
      ]},
      { id: "network", name: "Network", features: [
        f("branches", "Courier branches", "Hub and branch network"),
        f("cargo", "Cargo manifests", "Line-haul cargo and items"),
        f("tracking", "Tracking events", "Scan events and live tracking"),
      ]},
      { id: "settlement", name: "Settlement", features: [
        f("cod-remit", "COD remittance", "Cash-on-delivery collection and remittance"),
        f("courier-payments", "Courier payments", "Allocate courier payments"),
      ]},
    ],
  },
  {
    id: "fashion", name: "Fashion & Lifestyle", short: "Fashion", icon: "shirt", colorVar: "--mod-fashion",
    tagline: "Size matrix, lookbooks and seasonal drops",
    groups: [
      { id: "catalog", name: "Catalog", features: [
        f("size-matrix", "Size & colour matrix", "Variant grid per style"),
        f("lookbooks", "Lookbooks", "Curated outfits and collections"),
      ]},
      { id: "retail", name: "Retail", features: [
        f("try-buy", "Try & buy", "Doorstep trial with partial returns"),
        f("exchanges", "Exchanges", "Size exchanges without refund"),
      ]},
      { id: "merch", name: "Merchandising", features: [
        f("drops", "Seasonal drops", "Scheduled collection launches"),
        f("markdown-planner", "Markdown planner", "End-of-season price plan"),
      ]},
    ],
  },
  {
    id: "electronics", name: "Electronics & Gadgets", short: "Electronics", icon: "cpu", colorVar: "--mod-electronics",
    tagline: "Serial tracking, warranty and EMI",
    groups: [
      { id: "catalog", name: "Catalog", features: [
        f("spec-compare", "Spec sheets & compare", "Structured specs and comparison"),
        f("serial-imei", "Serial / IMEI tracking", "Unit-level serial tracking"),
      ]},
      { id: "after-sales", name: "After sales", features: [
        f("warranty", "Warranty registry", "Warranty registration and claims"),
        f("repairs", "Repair tickets", "Service centre tickets"),
      ]},
      { id: "finance", name: "Finance", features: [
        f("emi", "EMI plans", "Instalment plans by bank"),
        f("trade-in", "Trade-in", "Device trade-in valuation"),
      ]},
    ],
  },
];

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
