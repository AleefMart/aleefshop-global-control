<?php

namespace App\Http\Controllers\Api\V1\Core;

use App\Http\Controllers\Controller;
use App\Http\Requests\Core\StoreZoneRequest;
use App\Http\Resources\Core\ZoneResource;
use App\Models\Core\Zone;
use App\Services\Core\ZoneService;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class ZoneController extends Controller
{
    use ApiResponse;

    /** GET /api/v1/core/zones?country_id=&type=business&parent_id=&search= */
    public function index(Request $r)
    {
        $q = Zone::query()->search($r->search)
            ->when($r->filled('country_id'), fn ($q) => $q->where('country_id', $r->country_id))
            ->when($r->filled('type'), fn ($q) => $q->where('type', $r->type))
            ->when($r->filled('parent_id'), fn ($q) => $q->where('parent_id', $r->parent_id))
            ->orderBy('name');
        return $this->ok(ZoneResource::collection($q->paginate($this->perPage())));
    }

    public function store(StoreZoneRequest $r)
    {
        $data = $r->validated();
        if (! empty($data['parent_id']) && Zone::find($data['parent_id'])->country_id != $data['country_id']) {
            return $this->fail('Parent zone belongs to another country');
        }
        return $this->ok(new ZoneResource(Zone::create($data)), 'Zone created', 201);
    }

    public function update(Request $r, Zone $zone)
    {
        Gate::authorize('manageCountry', $zone->country);
        $zone->update($r->validate(['name' => ['string', 'max:120'], 'is_active' => ['boolean'], 'radius_km' => ['nullable', 'numeric', 'min:0.1'],
            'center_lat' => ['nullable', 'numeric'], 'center_lng' => ['nullable', 'numeric'], 'polygon' => ['nullable', 'array', 'min:3']]));
        return $this->ok(new ZoneResource($zone), 'Zone updated');
    }

    public function destroy(Zone $zone)
    {
        Gate::authorize('manageCountry', $zone->country);
        $zone->delete();
        return $this->ok(null, 'Zone deleted');
    }

    /** GET /api/v1/core/zones/locate?lat=&lng=&country_id= — business zones covering a point (Nearby) */
    public function locate(Request $r)
    {
        $d = $r->validate(['lat' => ['required', 'numeric'], 'lng' => ['required', 'numeric'], 'country_id' => ['nullable', 'integer']]);
        $hits = Zone::where('type', 'business')->where('is_active', true)
            ->when($d['country_id'] ?? null, fn ($q, $c) => $q->where('country_id', $c))->get()
            ->filter(fn ($z) => ZoneService::contains($z->toArray(), (float) $d['lat'], (float) $d['lng']))->values();
        return $this->ok(ZoneResource::collection($hits));
    }
}
