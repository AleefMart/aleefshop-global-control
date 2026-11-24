# AleefShop Core Foundation Engine — Sprint 1 (Laravel 11/12, PHP 8.2+)

Common core every business module and every store backend uses:
Global → Country → Zone/Area → Store business settings, 20 default business modules + "create module",
store/vendor categories, all ISO countries (249) and currencies (178), ISO languages (184) with RTL,
Google Translate detect/translate API, country tax/VAT rules, editable Local + Global policies
(privacy, terms, return, refund, shipping, seller, cookie, prohibited items, rewards), country / zone / store configuration.

## Install into the existing AleefMart Laravel app
1. Copy `app/`, `database/`, `routes/`, `resources/views/core`, `tests/` into the project root (all new files; nothing existing is overwritten — tables are prefixed `core_`).
2. `bootstrap/providers.php` → add `App\Providers\CoreServiceProvider::class`.
3. Sanctum: `php artisan install:api` (if not installed) and add `HasApiTokens` to `App\Models\User`.
4. `config/services.php` → add the `google_translate` block from `config/core_services_snippet.php`; `.env` → `GOOGLE_TRANSLATE_KEY=...`.
5. `php artisan migrate && php artisan db:seed --class=CoreSeeder`
6. Give your account master rights: `UPDATE users SET core_role='master' WHERE email='you@...';`
7. Admin panel: `/admin/core` · API: `/api/v1/core/*`
8. `php artisan test --filter=Core`

## Rules (enforced in services, covered by tests)
- Base currency is BDT; every conversion goes through BDT (`CurrencyService`). 1 currency unit = 100 points; points move between countries at real value, rounded down.
- Settings resolve Global → Country → Zone (top-down lineage) → Store; module-specific row beats generic row at the same level.
- `editable=false` at a level locks every level below it (API answers 423). Lower levels never modify higher rows.
- Global money is stored in BDT and shown in the country currency; local overrides are stored in local currency.
- Country admins act only on countries in `core_admin_countries`; store admins only on `users.core_store_id`; only `master` changes Global, enables countries, creates modules (fixes the "any admin can pick any country" finding).
- Tax: most specific rule wins (category > module > zone > country), then priority; inclusive or exclusive.
- Policies: publishing creates a new version and archives the previous one; `editable_below=false` forces lower scopes to use the higher text.
- Google key stays on the server; translations cached in `core_translations`; endpoint is auth + throttled.

## Standard JSON
`{ "success": true, "message": "OK", "data": [...], "meta": {"page":1,"per_page":20,"total":249,"last_page":13}, "errors": null }`
All list endpoints accept `search`, filters and `page` / `per_page` (max 100).

## API (prefix /api/v1/core)
Public: GET countries, countries/{iso2}, currencies, convert, points/convert, modules, modules/{slug}, zones, zones/locate, policies/effective/{type}, tax/quote, settings/resolve, languages
Auth (Sanctum): PATCH countries/{iso2}, PATCH currencies/{code}, POST/PATCH/DELETE modules, POST modules/{slug}/categories, POST/PATCH/DELETE zones, GET settings/definitions, PUT settings, GET/POST/PATCH policies, POST policies/{id}/publish, CRUD tax-rules, POST translate, POST translate/detect

## Verified
Ran on a fresh Laravel 12 + PHP 8.3 + SQLite: 24 tests, 66 assertions pass (11 rule unit tests, 8 API tests, 3 admin page tests).
Not verified: MySQL-specific behaviour, live Google Translate calls (no key), mail delivery of policy notifications.
Exchange rates in the seeder are demo values — connect a live rate feed before go-live.
