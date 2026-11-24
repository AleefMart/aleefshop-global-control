<?php

namespace App\Services\Core;

use App\Events\Core\BusinessModuleCreated;
use App\Models\Core\BusinessModule;
use App\Models\Core\StoreCategory;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class ModuleService
{
    /** Store ERP features every module gets (from the mostofa-Adnan Store ERP). */
    public const SHARED_FEATURES = ['pos', 'cash-register', 'online-orders', 'barcode', 'warehouses', 'stock-transfer',
        'stock-adjustment', 'purchases', 'suppliers', 'accounting', 'hr-payroll', 'courier', 'reports', 'customers', 'coupons'];

    public function create(array $data, ?int $userId = null): BusinessModule
    {
        return DB::transaction(function () use ($data, $userId) {
            $features = $data['features'] ?? [];
            if (! empty($data['copy_from_id'])) {
                $features = array_values(array_unique([...BusinessModule::findOrFail($data['copy_from_id'])->features ?? [], ...$features]));
            }
            $module = BusinessModule::create([
                'slug' => $data['slug'] ?? Str::slug($data['name']),
                'name' => $data['name'],
                'icon' => $data['icon'] ?? null,
                'description' => $data['description'] ?? null,
                'features' => array_values(array_unique([...self::SHARED_FEATURES, ...$features])),
                'is_default' => false,
                'is_active' => true,
            ]);
            foreach ($data['categories'] ?? [] as $name) $this->addCategory($module, ['name' => $name]);
            if (! empty($data['country_ids'])) {
                $module->countries()->syncWithoutDetaching(collect($data['country_ids'])->mapWithKeys(fn ($id) => [$id => ['is_enabled' => true]])->all());
            }
            app(AuditService::class)->log('module.create', 'global', 0, null, ['slug' => $module->slug], $userId);
            event(new BusinessModuleCreated($module));
            return $module->load('categories');
        });
    }

    public function addCategory(BusinessModule $module, array $data): StoreCategory
    {
        return $module->categories()->create([
            'slug' => $data['slug'] ?? Str::slug($data['name']),
            'name' => $data['name'],
            'parent_id' => $data['parent_id'] ?? null,
            'default_commission' => $data['default_commission'] ?? null,
        ]);
    }
}
