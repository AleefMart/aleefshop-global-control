<?php

namespace App\Http\Controllers\Api\V1\Core;

use App\Http\Controllers\Controller;
use App\Http\Requests\Core\StorePolicyRequest;
use App\Http\Resources\Core\PolicyResource;
use App\Models\Core\Policy;
use App\Services\Core\PolicyService;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class PolicyController extends Controller
{
    use ApiResponse;

    public function __construct(private PolicyService $policies) {}

    /** GET /api/v1/core/policies?type=&scope_type=&scope_id=&status=&locale=&search= (admin list) */
    public function index(Request $r)
    {
        $q = Policy::query()
            ->when($r->type, fn ($q, $v) => $q->where('type', $v))
            ->when($r->scope_type, fn ($q, $v) => $q->where('scope_type', $v))
            ->when($r->filled('scope_id'), fn ($q) => $q->where('scope_id', $r->scope_id))
            ->when($r->status, fn ($q, $v) => $q->where('status', $v))
            ->when($r->locale, fn ($q, $v) => $q->where('locale', $v))
            ->when($r->search, fn ($q, $v) => $q->where('title', 'like', "%$v%"))
            ->latest('updated_at');
        return $this->ok(PolicyResource::collection($q->paginate($this->perPage())));
    }

    /** GET /api/v1/core/policies/effective/{type}?country_id=&zone_id=&store_id=&locale= — public, used by web + app */
    public function effective(Request $r, string $type)
    {
        abort_unless(in_array($type, Policy::TYPES, true), 404);
        $chain = [['global', 0]];
        if ($r->filled('country_id')) $chain[] = ['country', (int) $r->country_id];
        if ($r->filled('zone_id')) $chain[] = ['zone', (int) $r->zone_id];
        if ($r->filled('store_id')) $chain[] = ['store', (int) $r->store_id];
        $p = $this->policies->effective($type, $chain, $r->input('locale', app()->getLocale()));
        return $p ? $this->ok(new PolicyResource($p)) : $this->fail('No published policy', 404);
    }

    public function store(StorePolicyRequest $r)
    {
        $d = $r->validated();
        $scopeId = $d['scope_type'] === 'global' ? 0 : (int) $d['scope_id'];
        Gate::authorize('manageScope', [$d['scope_type'], $scopeId, $d['country_id'] ?? null]);
        $p = Policy::create(['scope_type' => $d['scope_type'], 'scope_id' => $scopeId, 'type' => $d['type'], 'locale' => $d['locale'],
            'title' => $d['title'], 'body' => $d['body'], 'editable_below' => $d['editable_below'] ?? true,
            'status' => 'draft', 'version' => 0, 'updated_by' => $r->user()->id]);
        if ($d['publish'] ?? false) $p = $this->policies->publish($p, $r->user()->id);
        return $this->ok(new PolicyResource($p), 'Policy saved', 201);
    }

    public function update(Request $r, Policy $policy)
    {
        Gate::authorize('manageScope', [$policy->scope_type, $policy->scope_id, $r->input('country_id')]);
        if ($policy->status !== 'draft') return $this->fail('Published versions are read-only — create a new draft', 409);
        $policy->update($r->validate(['title' => ['string', 'max:160'], 'body' => ['string'], 'editable_below' => ['boolean']]));
        return $this->ok(new PolicyResource($policy), 'Draft updated');
    }

    public function publish(Request $r, Policy $policy)
    {
        Gate::authorize('manageScope', [$policy->scope_type, $policy->scope_id, $r->input('country_id')]);
        return $this->ok(new PolicyResource($this->policies->publish($policy, $r->user()->id)), 'Policy published');
    }
}
