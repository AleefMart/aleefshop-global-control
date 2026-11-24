<?php

namespace App\Http\Controllers\Api\V1\Core;

use App\Http\Controllers\Controller;
use App\Http\Requests\Core\UpsertSettingRequest;
use App\Models\Core\SettingDefinition;
use App\Models\Core\Zone;
use App\Services\Core\SettingResolver;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class SettingController extends Controller
{
    use ApiResponse;

    public function __construct(private SettingResolver $resolver) {}

    public function definitions() { return $this->ok(SettingDefinition::orderBy('group')->orderBy('sort')->get()); }

    /** GET /api/v1/core/settings/resolve?country_id=&zone_id=&store_id=&module_id=&group= — effective settings for a scope */
    public function resolve(Request $r)
    {
        $d = $r->validate(['country_id' => ['nullable', 'exists:core_countries,id'], 'zone_id' => ['nullable', 'exists:core_zones,id'],
            'store_id' => ['nullable', 'integer'], 'module_id' => ['nullable', 'exists:core_business_modules,id'], 'group' => ['nullable', 'string']]);
        $all = $this->resolver->resolveAll($d['country_id'] ?? null, $d['zone_id'] ?? null, $d['store_id'] ?? null, $d['module_id'] ?? null);
        if (! empty($d['group'])) $all = array_filter($all, fn ($s) => $s['group'] === $d['group']);
        return $this->ok($all);
    }

    /** PUT /api/v1/core/settings — write one override at one scope */
    public function upsert(UpsertSettingRequest $r)
    {
        $d = $r->validated();
        $scopeId = $d['scope_type'] === 'global' ? 0 : (int) $d['scope_id'];
        if ($d['scope_type'] === 'country') $d['country_id'] = $scopeId;
        if ($d['scope_type'] === 'zone' && Zone::find($scopeId)?->country_id != ($d['country_id'] ?? null)) {
            return $this->fail('Zone does not belong to this country');
        }
        Gate::authorize('manageScope', [$d['scope_type'], $scopeId, $d['country_id'] ?? null]);
        // Only Master may lock at Global; a store can never lock anything for others.
        if (($d['editable'] ?? true) === false && $d['scope_type'] === 'store') unset($d['editable']);
        try {
            $row = $this->resolver->write($d['scope_type'], $scopeId, $d['key'], $d, $d['module_id'] ?? null, $r->user()->id,
                $d['country_id'] ?? null, $d['zone_id'] ?? null);
        } catch (\DomainException $e) {
            return $this->fail($e->getMessage(), 423);
        }
        return $this->ok($row, 'Setting saved');
    }
}
