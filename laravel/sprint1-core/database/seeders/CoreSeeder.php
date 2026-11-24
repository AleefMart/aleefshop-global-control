<?php

namespace Database\Seeders;

use App\Models\Core\BusinessModule;
use App\Models\Core\BusinessSetting;
use App\Models\Core\Country;
use App\Models\Core\Currency;
use App\Models\Core\Language;
use App\Models\Core\Policy;
use App\Models\Core\SettingDefinition;
use App\Models\Core\TaxRule;
use App\Models\Core\Zone;
use App\Services\Core\ModuleService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/** php artisan db:seed --class=CoreSeeder   (idempotent: safe to run again) */
class CoreSeeder extends Seeder
{
    /** BDT per 1 unit. Demo values — replace with a live rate feed before go-live. */
    private const RATES = ['BDT' => 1, 'USD' => 122, 'EUR' => 132, 'GBP' => 155, 'AED' => 33.22, 'SAR' => 32.53, 'QAR' => 33.5,
        'OMR' => 317, 'KWD' => 397, 'BHD' => 324, 'INR' => 1.43, 'PKR' => 0.44, 'MYR' => 27.4, 'SGD' => 91, 'LKR' => 0.41, 'NPR' => 0.9,
        'CNY' => 16.9, 'JPY' => 0.8, 'CAD' => 88, 'AUD' => 80, 'TRY' => 3.6, 'EGP' => 2.5, 'IDR' => 0.0076, 'THB' => 3.5];

    private const ENABLED = [
        'BD' => ['live', 'Division', 'District', 'Asia/Dhaka', '+880', ['bn', 'en']],
        'AE' => ['live', 'Emirate', 'City', 'Asia/Dubai', '+971', ['ar', 'en']],
        'SA' => ['live', 'Province', 'City', 'Asia/Riyadh', '+966', ['ar', 'en']],
        'IN' => ['live', 'State', 'City', 'Asia/Kolkata', '+91', ['hi', 'en']],
        'PK' => ['live', 'Province', 'City', 'Asia/Karachi', '+92', ['ur', 'en']],
        'MY' => ['live', 'State', 'City', 'Asia/Kuala_Lumpur', '+60', ['ms', 'en']],
        'QA' => ['live', 'Municipality', 'City', 'Asia/Qatar', '+974', ['ar', 'en']],
        'OM' => ['pilot', 'Governorate', 'Wilayat', 'Asia/Muscat', '+968', ['ar', 'en']],
        'KW' => ['live', 'Governorate', 'City', 'Asia/Kuwait', '+965', ['ar', 'en']],
        'GB' => ['live', 'Nation', 'City', 'Europe/London', '+44', ['en', 'bn']],
        'US' => ['pilot', 'State', 'City', 'America/New_York', '+1', ['en']],
        'SG' => ['paused', 'Region', 'Planning area', 'Asia/Singapore', '+65', ['en', 'ms']],
    ];

    private const ACTIVE_LANGS = ['bn' => 'বাংলা', 'en' => 'English', 'ar' => 'العربية', 'hi' => 'हिन्दी', 'ur' => 'اردو', 'ms' => 'Bahasa Melayu'];
    private const RTL = ['ar', 'ur', 'fa', 'he', 'ps', 'yi', 'dv', 'ku', 'sd', 'ug'];

    public const MODULES = [
        'grocery' => ['Grocery ERP (Super Markets)', ['Small grocery', 'Supermarket', 'Hypermarket', 'Stationery', 'Convenience store', 'Organic store'], ['loose-weight', 'expiry-tracking', 'subscription-basket', 'slot-delivery']],
        'restaurant' => ['Food / Restaurant ERP', ['Restaurant', 'Cafe', 'Bakery', 'Grill shop', 'Juice shop', 'Cloud kitchen', 'Sweet shop'], ['kds', 'table-qr', 'recipe-costing', 'addons-variants', 'aggregator']],
        'pharmacy' => ['Pharmacy ERP', ['Retail pharmacy', 'Hospital pharmacy', 'Herbal / Ayurvedic', 'Medical equipment'], ['prescriptions', 'batch-expiry', 'generic-substitute', 'controlled-drugs']],
        'fish-seafood' => ['Fish, Seafood & Marination ERP', ['Fresh fish', 'Dry fish', 'Seafood', 'Marinated'], ['cut-clean-options', 'catch-date', 'marination-recipes', 'cold-chain']],
        'meat' => ['Meat & Marination ERP', ['Beef', 'Mutton', 'Chicken', 'Marinated meat', 'Halal butcher'], ['cut-options', 'halal-cert', 'marination-recipes', 'cold-chain']],
        'vegetables-fruits' => ['Vegetables & Fruits ERP', ['Vegetables', 'Fruits', 'Organic farm', 'Wholesale mandi'], ['loose-weight', 'grade-sorting', 'farm-source', 'wastage']],
        'ecommerce' => ['Ecommerce Shopping ERP', ['Fashion', 'Electronics', 'Home & Living', 'Beauty', 'Kids & Toys', 'Sports'], ['variants', 'size-guide', 'warranty', 'flash-sale']],
        'parcel' => ['Parcel & Courier ERP', ['Same-day', 'Intercity', 'International', 'Cargo'], ['awb', 'weight-pricing', 'cod-remittance', 'hub-scan']],
        'delivery-rider' => ['Delivery Rider ERP', ['Bike rider', 'Bicycle rider', 'Van driver'], ['shift-planner', 'auto-assign', 'earnings', 'live-tracking']],
        'personal-shopper' => ['Personal Shopper ERP', ['Grocery shopper', 'Gift shopper', 'Errand runner'], ['shopping-list', 'substitution-approval', 'receipt-capture']],
        'passenger-ride' => ['Passenger Ride ERP', ['Bike', 'Car', 'CNG / Auto', 'Premium'], ['surge', 'fare-estimate', 'sos', 'driver-kyc']],
        'car-rental' => ['Car Rental ERP', ['Self drive', 'With driver', 'Airport transfer', 'Monthly lease'], ['fleet-calendar', 'deposit-hold', 'damage-check', 'km-limit']],
        'services' => ['Service Provider ERP', ['Home cleaning', 'Repair & maintenance', 'Beauty at home', 'Tutoring', 'Pest control'], ['job-quote', 'technician-dispatch', 'service-warranty']],
        'b2b' => ['B2B ERP', ['Wholesaler', 'Distributor', 'Manufacturer', 'Importer'], ['tier-pricing', 'moq', 'credit-limit', 'rfq', 'purchase-orders']],
        'buy-sell' => ['Buy & Sell ERP', ['Used phones', 'Vehicles', 'Property', 'Furniture'], ['listing-moderation', 'chat-offers', 'escrow', 'boost-ads']],
        'auction' => ['Auction ERP', ['English auction', 'Reverse auction', 'Sealed bid'], ['bid-engine', 'reserve-price', 'anti-sniping', 'deposit']],
        'appointment' => ['Appointment ERP', ['Doctor', 'Salon', 'Consultant', 'Lawyer'], ['slot-calendar', 'reminders', 'no-show-fee', 'video-call']],
        'booking' => ['Booking ERP', ['Hotel', 'Event', 'Venue', 'Tour'], ['availability-calendar', 'seat-map', 'dynamic-pricing', 'cancellation-rules']],
        'digital' => ['Digital Products ERP', ['E-books', 'Software', 'Courses', 'Gift cards', 'Top-up'], ['license-keys', 'secure-download', 'instant-delivery']],
        'library' => ['Library / Book Shop ERP', ['Book shop', 'Library', 'Second-hand books', 'Stationery'], ['isbn-lookup', 'lending', 'late-fee', 'pre-order']],
    ];

    public const SETTINGS = [
        // key, label, group, type, default (money = BDT), help
        ['cod', 'Cash on delivery', 'checkout', 'toggle', null, 'Allow COD at checkout'],
        ['digital_payments', 'Digital payments', 'checkout', 'toggle', null, 'Cards, wallets, mobile banking'],
        ['wallet', 'Customer wallet', 'checkout', 'toggle', null, 'Top-up and pay with balance'],
        ['guest_checkout', 'Guest checkout', 'checkout', 'toggle', null, 'Order without an account'],
        ['multi_vendor_cart', 'Multi-vendor cart', 'checkout', 'toggle', null, 'Items from several stores in one cart'],
        ['min_order', 'Minimum order', 'checkout', 'money', ['amount' => 300], 'Smallest order value'],
        ['max_cod', 'Max COD amount', 'checkout', 'money', ['amount' => 30000], 'Above this, prepayment is required'],
        ['scheduled_delivery', 'Scheduled delivery', 'delivery', 'toggle', null, 'Customer picks a delivery slot'],
        ['delivery_base_fee', 'Base delivery fee', 'delivery', 'money', ['amount' => 60], 'Before zone surcharge'],
        ['free_delivery_over', 'Free delivery over', 'delivery', 'money', ['amount' => 2000], 'Order value for free delivery'],
        ['delivery_radius_km', 'Max delivery radius', 'delivery', 'number', ['amount' => 10], 'Kilometres from store'],
        ['tax_enabled', 'Tax / VAT', 'tax', 'toggle', null, 'Apply tax rules of the country'],
        ['prices_include_tax', 'Prices include tax', 'tax', 'toggle', null, 'Shown prices already contain VAT'],
        ['commission', 'Platform commission', 'rules', 'percent', ['amount' => 12], 'Default store commission'],
        ['return_window', 'Return window', 'rules', 'days', ['amount' => 7], 'Days to request a return'],
        ['review_moderation', 'Review moderation', 'rules', 'toggle', null, 'Approve reviews before publishing'],
        ['rewards', 'Reward points', 'rewards', 'toggle', null, 'Earn and redeem points (1 unit = 100 points)'],
        ['earn_percent', 'Points earn rate', 'rewards', 'percent', ['amount' => 1], '% of order value given as points'],
        ['max_redeem_percent', 'Max redeem per order', 'rewards', 'percent', ['amount' => 20], '% of order payable with points'],
        ['cashback', 'Cashback', 'rewards', 'toggle', null, 'Cashback to wallet'],
        ['user_collaboration', 'User collaboration', 'community', 'toggle', null, 'Group buying, shared carts, community'],
        ['auto_translate', 'Auto translate listings', 'language', 'toggle', null, 'Translate product text with Google Translate'],
    ];

    public function run(): void
    {
        DB::transaction(function () {
            $this->currencies();
            $this->languages();
            $this->countries();
            $this->modules();
            $this->settings();
            $this->policies();
            $this->taxesAndZones();
        });
    }

    private function json(string $f): array { return json_decode(file_get_contents(database_path("data/{$f}.json")), true); }

    private function currencies(): void
    {
        foreach ($this->json('currencies') as $c) {
            Currency::updateOrCreate(['code' => $c['code']], ['numeric_code' => $c['numeric'], 'name' => $c['name'], 'symbol' => $c['symbol'],
                'decimals' => in_array($c['code'], ['KWD', 'OMR', 'BHD', 'JOD', 'TND', 'LYD', 'IQD'], true) ? 3 : (in_array($c['code'], ['JPY', 'KRW', 'VND', 'CLP'], true) ? 0 : 2),
                'rate_to_bdt' => self::RATES[$c['code']] ?? 1, 'is_active' => isset(self::RATES[$c['code']]), 'rate_updated_at' => now()]);
        }
    }

    private function languages(): void
    {
        foreach ($this->json('languages') as $l) {
            Language::updateOrCreate(['code' => $l['code']], ['name' => $l['name'], 'native_name' => self::ACTIVE_LANGS[$l['code']] ?? null,
                'rtl' => in_array($l['code'], self::RTL, true), 'is_active' => isset(self::ACTIVE_LANGS[$l['code']])]);
        }
    }

    private function countries(): void
    {
        $cur = Currency::pluck('id', 'code');
        $lang = Language::pluck('id', 'code');
        foreach ($this->json('countries') as $c) {
            $cfg = self::ENABLED[$c['iso2']] ?? null;
            $country = Country::updateOrCreate(['iso2' => $c['iso2']], [
                'iso3' => $c['iso3'], 'numeric_code' => $c['numeric'], 'name' => $c['name'], 'currency_id' => $cur[$c['currency']] ?? null,
                'status' => $cfg[0] ?? 'disabled', 'level1_label' => $cfg[1] ?? 'State', 'level2_label' => $cfg[2] ?? 'City',
                'timezone' => $cfg[3] ?? null, 'phone_code' => $cfg[4] ?? null, 'default_language' => $cfg[5][0] ?? 'en']);
            if ($cfg) $country->languages()->sync(collect($cfg[5])->map(fn ($l) => $lang[$l] ?? null)->filter()->all());
        }
    }

    private function modules(): void
    {
        $sort = 0;
        foreach (self::MODULES as $slug => [$name, $cats, $features]) {
            $m = BusinessModule::updateOrCreate(['slug' => $slug], ['name' => $name, 'is_default' => true, 'is_active' => true, 'sort' => $sort++,
                'features' => array_values(array_unique([...ModuleService::SHARED_FEATURES, ...$features]))]);
            foreach ($cats as $c) $m->categories()->firstOrCreate(['slug' => Str::slug($c)], ['name' => $c]);
        }
        $bd = Country::where('iso2', 'BD')->first();
        $bd?->modules()->syncWithoutDetaching(BusinessModule::pluck('id')->mapWithKeys(fn ($id) => [$id => ['is_enabled' => true]])->all());
        foreach (Country::enabled()->where('iso2', '!=', 'BD')->get() as $c) {
            $c->modules()->syncWithoutDetaching(BusinessModule::whereIn('slug', ['grocery', 'restaurant', 'pharmacy', 'ecommerce'])->pluck('id')
                ->mapWithKeys(fn ($id) => [$id => ['is_enabled' => true]])->all());
        }
    }

    private function settings(): void
    {
        foreach (self::SETTINGS as $i => [$key, $label, $group, $type, $default, $help]) {
            SettingDefinition::updateOrCreate(['key' => $key], compact('label', 'group', 'type', 'help') + ['default_value' => $default, 'sort' => $i]);
            BusinessSetting::firstOrCreate(['scope_type' => 'global', 'scope_id' => 0, 'module_id' => null, 'key' => $key],
                ['enabled' => $key !== 'guest_checkout', 'editable' => true, 'value' => $default]);
        }
        $id = fn ($iso) => Country::where('iso2', $iso)->value('id');
        $over = [['GB', 'cod', false, null], ['US', 'cod', false, null], ['AE', 'guest_checkout', true, null],
            ['AE', 'max_cod', true, ['amount' => 1000]], ['AE', 'min_order', true, ['amount' => 20]]];
        foreach ($over as [$iso, $key, $enabled, $value]) {
            if ($cid = $id($iso)) BusinessSetting::firstOrCreate(['scope_type' => 'country', 'scope_id' => $cid, 'module_id' => null, 'key' => $key],
                ['enabled' => $enabled, 'editable' => true, 'value' => $value]);
        }
    }

    private function policies(): void
    {
        $texts = [
            'privacy' => ['Privacy Policy', 'AleefShop collects only the data needed to process orders, deliveries and payments. We never sell personal data. Customers may request export or deletion of their data at any time.'],
            'terms' => ['Terms & Conditions', 'By using AleefShop you agree to the marketplace terms, the refund policy of your country and the reward point rules for your market. 1 unit of local currency = 100 points.'],
            'return' => ['Return Policy', 'Unopened items may be returned within the return window shown at checkout. Perishables (fish, meat, vegetables, cooked food) are refundable only if damaged or wrong on delivery.'],
            'refund' => ['Refund Policy', 'Approved refunds go to the original payment method or the AleefShop wallet within 7 working days.'],
            'shipping' => ['Delivery & Shipping Policy', 'Delivery fees depend on the business zone and order value. Scheduled slots are honoured within the window shown; late deliveries earn bonus points.'],
            'seller' => ['Seller Policy', 'Stores must list genuine products, honour displayed prices and dispatch within the promised time. Prohibited items are blocked platform-wide.'],
            'cookie' => ['Cookie Policy', 'We use essential cookies for sign-in and cart, and optional analytics cookies you can switch off.'],
            'prohibited_items' => ['Prohibited Items', 'Weapons, illegal drugs, counterfeit goods and items banned by local law cannot be sold.'],
            'rewards' => ['Reward Points Rules', 'Points are earned per order and stored in your local currency at 100 points per unit. Moving country converts points at their real value via BDT.'],
        ];
        foreach ($texts as $type => [$title, $body]) {
            Policy::firstOrCreate(['scope_type' => 'global', 'scope_id' => 0, 'type' => $type, 'locale' => 'en', 'version' => 1],
                ['title' => $title, 'body' => $body, 'status' => 'published', 'published_at' => now(), 'editable_below' => $type !== 'prohibited_items']);
        }
        if ($bd = Country::where('iso2', 'BD')->value('id')) {
            Policy::firstOrCreate(['scope_type' => 'country', 'scope_id' => $bd, 'type' => 'return', 'locale' => 'bn', 'version' => 1],
                ['title' => 'রিটার্ন নীতি', 'body' => 'না খোলা পণ্য ৭ দিনের মধ্যে ফেরত দেওয়া যাবে। মাছ, মাংস, সবজি ও রান্না করা খাবার শুধু ক্ষতিগ্রস্ত বা ভুল হলে ফেরতযোগ্য। ভোক্তা-অধিকার সংরক্ষণ আইন ২০০৯ প্রযোজ্য।',
                    'status' => 'published', 'published_at' => now()]);
        }
    }

    private function taxesAndZones(): void
    {
        $vat = ['BD' => 7.5, 'AE' => 5, 'SA' => 15, 'IN' => 18, 'PK' => 17, 'MY' => 8, 'QA' => 0, 'OM' => 5, 'KW' => 0, 'GB' => 20, 'US' => 0, 'SG' => 9];
        foreach ($vat as $iso => $rate) {
            if ($cid = Country::where('iso2', $iso)->value('id')) {
                TaxRule::firstOrCreate(['country_id' => $cid, 'zone_id' => null, 'module_id' => null, 'category_id' => null, 'name' => $iso === 'IN' ? 'GST' : 'VAT'],
                    ['rate' => $rate, 'inclusive' => in_array($iso, ['AE', 'GB', 'SA'], true), 'priority' => 0, 'is_active' => true]);
            }
        }
        $bd = Country::where('iso2', 'BD')->first();
        if (! $bd) return;
        $rest = BusinessModule::where('slug', 'restaurant')->value('id');
        TaxRule::firstOrCreate(['country_id' => $bd->id, 'module_id' => $rest, 'name' => 'Restaurant VAT'], ['rate' => 5, 'inclusive' => false, 'priority' => 1]);
        $tree = ['Dhaka' => ['Dhaka' => ['Gulshan', 'Dhanmondi', 'Mirpur', 'Uttara'], 'Gazipur' => ['Tongi']],
            'Chattogram' => ['Chattogram' => ['Agrabad', 'Panchlaish']], 'Sylhet' => ['Sylhet' => ['Zindabazar', 'Ambarkhana'], 'Moulvibazar' => ['Sreemangal']]];
        foreach ($tree as $region => $cities) {
            $r = Zone::firstOrCreate(['country_id' => $bd->id, 'type' => 'region', 'name' => $region]);
            foreach ($cities as $city => $areas) {
                $c = Zone::firstOrCreate(['country_id' => $bd->id, 'type' => 'city', 'name' => $city, 'parent_id' => $r->id]);
                foreach ($areas as $a) Zone::firstOrCreate(['country_id' => $bd->id, 'type' => 'area', 'name' => $a, 'parent_id' => $c->id]);
            }
        }
        $dhaka = Zone::where(['country_id' => $bd->id, 'type' => 'city', 'name' => 'Dhaka'])->first();
        Zone::firstOrCreate(['country_id' => $bd->id, 'type' => 'business', 'name' => 'Gulshan Express 5 km'],
            ['parent_id' => $dhaka?->id, 'center_lat' => 23.7925, 'center_lng' => 90.4078, 'radius_km' => 5]);
        Zone::firstOrCreate(['country_id' => $bd->id, 'type' => 'business', 'name' => 'Sylhet City 6 km'],
            ['center_lat' => 24.8949, 'center_lng' => 91.8687, 'radius_km' => 6]);
    }
}
