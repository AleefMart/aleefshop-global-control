export type Lang = "en" | "bn" | "ar" | "hi" | "ur" | "ms";

export const LANGUAGES: { code: Lang; name: string; native: string; rtl: boolean }[] = [
  { code: "en", name: "English", native: "English", rtl: false },
  { code: "bn", name: "Bangla", native: "বাংলা", rtl: false },
  { code: "ar", name: "Arabic", native: "العربية", rtl: true },
  { code: "hi", name: "Hindi", native: "हिन्दी", rtl: false },
  { code: "ur", name: "Urdu", native: "اردو", rtl: true },
  { code: "ms", name: "Malay", native: "Bahasa Melayu", rtl: false },
];

const KEYS = [
  "dashboard", "countries", "modules", "currency", "rewards", "languages", "stores", "zones", "addons",
  "reports", "settings", "globalControl", "commerce", "countryWorkspace", "erpEngines", "search",
  "allCountries", "allModules", "region", "city", "store", "zone", "nearby", "global", "detect",
  "scope", "gmv", "orders", "activeModules", "activity", "save", "publish", "policy", "terms", "rules", "common",
] as const;
export type TKey = (typeof KEYS)[number];

type Dict = Record<TKey, string>;

const en: Dict = {
  dashboard: "Dashboard", countries: "Country businesses", modules: "Business modules", currency: "Currency desk",
  rewards: "Rewards & conversion", languages: "Languages", stores: "Stores & sellers", zones: "Business zones",
  addons: "Add-on studio", reports: "Reports", settings: "Business settings", globalControl: "Global control",
  commerce: "Commerce", countryWorkspace: "Country workspace", erpEngines: "ERP engines", search: "Search features, buttons, stores…",
  allCountries: "All countries", allModules: "All modules", region: "State / Division", city: "District / City",
  store: "Store / Seller", zone: "Business zone", nearby: "Nearby zones", global: "Global", detect: "Detect location",
  scope: "Resolved scope", gmv: "Settled GMV", orders: "Orders", activeModules: "Active modules", activity: "Activity",
  save: "Save", publish: "Publish", policy: "Business policy", terms: "Terms & conditions", rules: "Country rules", common: "Common settings",
};

const bn: Dict = {
  dashboard: "ড্যাশবোর্ড", countries: "দেশভিত্তিক ব্যবসা", modules: "বিজনেস মডিউল", currency: "কারেন্সি ডেস্ক",
  rewards: "রিওয়ার্ড ও কনভার্সন", languages: "ভাষা", stores: "স্টোর ও সেলার", zones: "বিজনেস জোন",
  addons: "অ্যাড-অন স্টুডিও", reports: "রিপোর্ট", settings: "ব্যবসার সেটিংস", globalControl: "গ্লোবাল কন্ট্রোল",
  commerce: "কমার্স", countryWorkspace: "দেশের ওয়ার্কস্পেস", erpEngines: "ERP ইঞ্জিন", search: "ফিচার, বাটন, স্টোর খুঁজুন…",
  allCountries: "সব দেশ", allModules: "সব মডিউল", region: "বিভাগ / প্রদেশ", city: "জেলা / শহর",
  store: "স্টোর / সেলার", zone: "বিজনেস জোন", nearby: "কাছের জোন", global: "গ্লোবাল", detect: "লোকেশন শনাক্ত",
  scope: "নির্বাচিত স্কোপ", gmv: "সেটেলড GMV", orders: "অর্ডার", activeModules: "চালু মডিউল", activity: "কার্যক্রম",
  save: "সেভ", publish: "প্রকাশ", policy: "ব্যবসার নীতি", terms: "শর্তাবলি", rules: "দেশের নিয়ম", common: "সাধারণ সেটিংস",
};

const ar: Dict = {
  dashboard: "لوحة التحكم", countries: "أعمال الدول", modules: "وحدات الأعمال", currency: "مكتب العملات",
  rewards: "المكافآت والتحويل", languages: "اللغات", stores: "المتاجر والبائعون", zones: "مناطق الأعمال",
  addons: "استوديو الإضافات", reports: "التقارير", settings: "إعدادات الأعمال", globalControl: "التحكم العالمي",
  commerce: "التجارة", countryWorkspace: "مساحة الدولة", erpEngines: "محركات ERP", search: "ابحث عن الميزات والأزرار والمتاجر…",
  allCountries: "كل الدول", allModules: "كل الوحدات", region: "الولاية / الإمارة", city: "المدينة / المنطقة",
  store: "متجر / بائع", zone: "منطقة الأعمال", nearby: "المناطق القريبة", global: "عالمي", detect: "تحديد الموقع",
  scope: "النطاق المحدد", gmv: "إجمالي المبيعات", orders: "الطلبات", activeModules: "الوحدات النشطة", activity: "النشاط",
  save: "حفظ", publish: "نشر", policy: "سياسة العمل", terms: "الشروط والأحكام", rules: "قواعد الدولة", common: "الإعدادات العامة",
};

const hi: Dict = {
  dashboard: "डैशबोर्ड", countries: "देश व्यवसाय", modules: "बिज़नेस मॉड्यूल", currency: "मुद्रा डेस्क",
  rewards: "रिवॉर्ड और रूपांतरण", languages: "भाषाएँ", stores: "स्टोर और विक्रेता", zones: "बिज़नेस ज़ोन",
  addons: "ऐड-ऑन स्टूडियो", reports: "रिपोर्ट", settings: "व्यवसाय सेटिंग्स", globalControl: "ग्लोबल कंट्रोल",
  commerce: "कॉमर्स", countryWorkspace: "देश वर्कस्पेस", erpEngines: "ERP इंजन", search: "फ़ीचर, बटन, स्टोर खोजें…",
  allCountries: "सभी देश", allModules: "सभी मॉड्यूल", region: "राज्य / प्रांत", city: "ज़िला / शहर",
  store: "स्टोर / विक्रेता", zone: "बिज़नेस ज़ोन", nearby: "नज़दीकी ज़ोन", global: "ग्लोबल", detect: "स्थान पहचानें",
  scope: "चयनित स्कोप", gmv: "सेटल्ड GMV", orders: "ऑर्डर", activeModules: "सक्रिय मॉड्यूल", activity: "गतिविधि",
  save: "सेव", publish: "प्रकाशित", policy: "व्यवसाय नीति", terms: "नियम और शर्तें", rules: "देश के नियम", common: "सामान्य सेटिंग्स",
};

const ur: Dict = {
  dashboard: "ڈیش بورڈ", countries: "ملکی کاروبار", modules: "بزنس ماڈیولز", currency: "کرنسی ڈیسک",
  rewards: "انعامات اور تبادلہ", languages: "زبانیں", stores: "اسٹور اور فروخت کنندگان", zones: "بزنس زونز",
  addons: "ایڈ آن اسٹوڈیو", reports: "رپورٹس", settings: "کاروباری ترتیبات", globalControl: "عالمی کنٹرول",
  commerce: "کامرس", countryWorkspace: "ملکی ورک اسپیس", erpEngines: "ERP انجن", search: "فیچرز، بٹن، اسٹور تلاش کریں…",
  allCountries: "تمام ممالک", allModules: "تمام ماڈیولز", region: "صوبہ / ڈویژن", city: "ضلع / شہر",
  store: "اسٹور / فروخت کنندہ", zone: "بزنس زون", nearby: "قریبی زونز", global: "عالمی", detect: "مقام معلوم کریں",
  scope: "منتخب دائرہ", gmv: "سیٹلڈ GMV", orders: "آرڈرز", activeModules: "فعال ماڈیولز", activity: "سرگرمی",
  save: "محفوظ کریں", publish: "شائع کریں", policy: "کاروباری پالیسی", terms: "شرائط و ضوابط", rules: "ملکی قواعد", common: "عام ترتیبات",
};

const ms: Dict = {
  dashboard: "Papan pemuka", countries: "Perniagaan negara", modules: "Modul perniagaan", currency: "Meja mata wang",
  rewards: "Ganjaran & penukaran", languages: "Bahasa", stores: "Kedai & penjual", zones: "Zon perniagaan",
  addons: "Studio tambahan", reports: "Laporan", settings: "Tetapan perniagaan", globalControl: "Kawalan global",
  commerce: "Perdagangan", countryWorkspace: "Ruang kerja negara", erpEngines: "Enjin ERP", search: "Cari ciri, butang, kedai…",
  allCountries: "Semua negara", allModules: "Semua modul", region: "Negeri / Wilayah", city: "Daerah / Bandar",
  store: "Kedai / Penjual", zone: "Zon perniagaan", nearby: "Zon berdekatan", global: "Global", detect: "Kesan lokasi",
  scope: "Skop dipilih", gmv: "GMV diselesaikan", orders: "Pesanan", activeModules: "Modul aktif", activity: "Aktiviti",
  save: "Simpan", publish: "Terbit", policy: "Dasar perniagaan", terms: "Terma & syarat", rules: "Peraturan negara", common: "Tetapan umum",
};

export const DICTS: Record<Lang, Dict> = { en, bn, ar, hi, ur, ms };

export function translate(lang: Lang, key: TKey): string {
  return DICTS[lang][key] ?? en[key];
}
