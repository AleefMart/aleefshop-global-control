<?php

namespace App\Http\Controllers\Api\V1\Core;

use App\Http\Controllers\Controller;
use App\Http\Resources\Core\CountryResource;
use App\Http\Resources\Core\CurrencyResource;
use App\Models\Core\Country;
use App\Models\Core\Currency;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class CountryController extends Controller
{
    use ApiResponse;

    /** GET /api/v1/core/countries?search=&status=live&page= */
    public function index(Request $r)
    {
        $q = Country::with('currency')->search($r->string('search')->toString() ?: null)
            ->when($r->filled('status'), fn ($q) => $q->whereIn('status', explode(',', $r->status)))
            ->orderBy('name');
        return $this->ok(CountryResource::collection($q->paginate($this->perPage())));
    }

    public function show(Country $country)
    {
        return $this->ok(new CountryResource($country->load('currency', 'languages', 'modules')));
    }

    /** PATCH status / currency / labels / languages / modules — country configuration */
    public function update(Request $r, Country $country)
    {
        Gate::authorize('manageCountry', $country);
        $data = $r->validate([
            'status' => ['in:disabled,pilot,live,paused'], 'currency_id' => ['exists:core_currencies,id'],
            'default_language' => ['string', 'max:8'], 'timezone' => ['timezone'],
            'level1_label' => ['string', 'max:40'], 'level2_label' => ['string', 'max:40'],
            'language_ids' => ['array'], 'language_ids.*' => ['exists:core_languages,id'],
            'module_ids' => ['array'], 'module_ids.*' => ['exists:core_business_modules,id'],
        ]);
        if (isset($data['status']) && ! Gate::allows('manageGlobal', Country::class)) {
            return $this->fail('Only the Master Admin can enable or disable a country', 403);
        }
        $country->update($data);
        if (isset($data['language_ids'])) $country->languages()->sync($data['language_ids']);
        if (isset($data['module_ids'])) {
            $country->modules()->sync(collect($data['module_ids'])->mapWithKeys(fn ($id) => [$id => ['is_enabled' => true]])->all());
        }
        return $this->ok(new CountryResource($country->load('currency', 'languages', 'modules')), 'Country updated');
    }

    /** GET /api/v1/core/currencies?active=1 */
    public function currencies(Request $r)
    {
        $q = Currency::query()->when($r->boolean('active'), fn ($q) => $q->where('is_active', true))
            ->when($r->filled('search'), fn ($q) => $q->where(fn ($w) => $w->where('code', 'like', "%{$r->search}%")->orWhere('name', 'like', "%{$r->search}%")))
            ->orderBy('code');
        return $this->ok(CurrencyResource::collection($q->paginate($this->perPage())));
    }

    public function updateRate(Request $r, Currency $currency)
    {
        Gate::authorize('manageGlobal', Country::class);
        if ($currency->code === 'BDT') return $this->fail('BDT is the base currency; its rate is always 1');
        $data = $r->validate(['rate_to_bdt' => ['required', 'numeric', 'gt:0'], 'is_active' => ['boolean']]);
        $currency->update($data + ['rate_updated_at' => now()]);
        return $this->ok(new CurrencyResource($currency), 'Rate updated');
    }
}
