<?php

namespace App\Http\Controllers\Api\V1\Core;

use App\Http\Controllers\Controller;
use App\Http\Requests\Core\StoreTaxRuleRequest;
use App\Http\Resources\Core\TaxRuleResource;
use App\Models\Core\TaxRule;
use App\Services\Core\TaxService;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class TaxRuleController extends Controller
{
    use ApiResponse;

    public function index(Request $r)
    {
        $q = TaxRule::query()->when($r->country_id, fn ($q, $v) => $q->where('country_id', $v))
            ->when($r->module_id, fn ($q, $v) => $q->where('module_id', $v))
            ->when($r->search, fn ($q, $v) => $q->where('name', 'like', "%$v%"))
            ->orderByDesc('priority');
        return $this->ok(TaxRuleResource::collection($q->paginate($this->perPage())));
    }

    public function store(StoreTaxRuleRequest $r) { return $this->ok(new TaxRuleResource(TaxRule::create($r->validated())), 'Tax rule created', 201); }

    public function update(StoreTaxRuleRequest $r, TaxRule $taxRule)
    {
        $taxRule->update($r->validated());
        return $this->ok(new TaxRuleResource($taxRule), 'Tax rule updated');
    }

    public function destroy(TaxRule $taxRule)
    {
        Gate::authorize('manageCountry', $taxRule->country);
        $taxRule->delete();
        return $this->ok(null, 'Tax rule deleted');
    }

    /** GET /api/v1/core/tax/quote?country_id=&amount=&zone_id=&module_id=&category_id= */
    public function quote(Request $r, TaxService $tax)
    {
        $d = $r->validate(['country_id' => ['required', 'exists:core_countries,id'], 'amount' => ['required', 'numeric', 'min:0'],
            'zone_id' => ['nullable', 'integer'], 'module_id' => ['nullable', 'integer'], 'category_id' => ['nullable', 'integer']]);
        return $this->ok($tax->quote($d['country_id'], (float) $d['amount'], $d['zone_id'] ?? null, $d['module_id'] ?? null, $d['category_id'] ?? null));
    }
}
