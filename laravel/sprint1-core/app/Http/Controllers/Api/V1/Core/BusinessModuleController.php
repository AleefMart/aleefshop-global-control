<?php

namespace App\Http\Controllers\Api\V1\Core;

use App\Http\Controllers\Controller;
use App\Http\Requests\Core\StoreBusinessModuleRequest;
use App\Http\Requests\Core\StoreStoreCategoryRequest;
use App\Http\Resources\Core\BusinessModuleResource;
use App\Http\Resources\Core\StoreCategoryResource;
use App\Models\Core\BusinessModule;
use App\Services\Core\ModuleService;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class BusinessModuleController extends Controller
{
    use ApiResponse;

    public function __construct(private ModuleService $modules) {}

    /** GET /api/v1/core/modules?search=&country=BD&active=1 */
    public function index(Request $r)
    {
        $q = BusinessModule::with('categories')->search($r->search)
            ->when($r->boolean('active'), fn ($q) => $q->where('is_active', true))
            ->when($r->filled('country'), fn ($q) => $q->whereHas('countries', fn ($c) => $c->where('iso2', strtoupper($r->country))->where('core_country_module.is_enabled', true)))
            ->orderBy('sort')->orderBy('name');
        return $this->ok(BusinessModuleResource::collection($q->paginate($this->perPage())));
    }

    public function show(BusinessModule $module) { return $this->ok(new BusinessModuleResource($module->load('categories'))); }

    public function store(StoreBusinessModuleRequest $r)
    {
        return $this->ok(new BusinessModuleResource($this->modules->create($r->validated(), $r->user()->id)), 'Business module created', 201);
    }

    public function update(Request $r, BusinessModule $module)
    {
        Gate::authorize('manageGlobal', BusinessModule::class);
        $module->update($r->validate(['name' => ['string', 'max:80'], 'icon' => ['nullable', 'string'], 'description' => ['nullable', 'string'],
            'features' => ['array'], 'is_active' => ['boolean'], 'sort' => ['integer']]));
        return $this->ok(new BusinessModuleResource($module->load('categories')), 'Business module updated');
    }

    public function destroy(BusinessModule $module)
    {
        Gate::authorize('manageGlobal', BusinessModule::class);
        if ($module->is_default) return $this->fail('Default modules can be disabled but not deleted', 409);
        $module->delete();
        return $this->ok(null, 'Business module deleted');
    }

    public function storeCategory(StoreStoreCategoryRequest $r, BusinessModule $module)
    {
        return $this->ok(new StoreCategoryResource($this->modules->addCategory($module, $r->validated())), 'Store category created', 201);
    }
}
