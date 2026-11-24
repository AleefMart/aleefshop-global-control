<?php

namespace App\Services\Core;

use App\Models\Core\BusinessSetting;
use App\Models\Core\Country;
use App\Models\Core\SettingDefinition;
use App\Models\Core\Zone;
use Illuminate\Support\Facades\DB;

/**
 * Resolves a business setting through Global -> Country -> Zone(s) -> Store.
 *
 * Rules:
 * 1. A lower level replaces the value above it.
 * 2. If any level is editable=false, everything below it is locked to that level's value.
 * 3. At the same level, a module-specific row beats the generic row.
 * 4. Money is stored in the scope's own currency (Global = BDT) and returned in the target currency.
 * 5. Writing a lower level never touches rows of a higher level.
 */
class SettingResolver
{
    public function __construct(private CurrencyService $fx) {}

    /**
     * Pure resolution over pre-loaded rows, so it can be unit tested without a DB.
     *
     * @param array $levels list of ['scope'=>'global'|'country'|'zone'|'store','id'=>int,'currency'=>string,
     *                      'generic'=>?array row, 'module'=>?array row]   (row = enabled, editable, value)
     */
    public function resolveLevels(array $def, array $levels, string $targetCurrency): array
    {
        $current = ['enabled' => true, 'editable' => true, 'value' => $def['default_value'] ?? null,
            'source' => 'default', 'source_id' => 0, 'currency' => CurrencyService::BASE, 'locked' => false, 'locked_by' => null];

        foreach ($levels as $lvl) {
            $row = $lvl['module'] ?? $lvl['generic'] ?? null;
            if (! $row) continue;
            if (! $current['editable']) {           // locked by a higher level
                $current['locked'] = true;
                continue;
            }
            $current = array_merge($current, [
                'enabled' => (bool) ($row['enabled'] ?? true),
                'editable' => (bool) ($row['editable'] ?? true),
                'value' => array_key_exists('value', $row) ? $row['value'] : $current['value'],
                'source' => $lvl['scope'], 'source_id' => $lvl['id'] ?? 0, 'currency' => $lvl['currency'],
            ]);
            if (! $current['editable']) $current['locked_by'] = $lvl['scope'];
        }

        if (($def['type'] ?? null) === 'money' && isset($current['value']['amount'])) {
            $current['value']['amount'] = $this->fx->convert((float) $current['value']['amount'], $current['currency'], $targetCurrency);
            $current['value']['currency'] = $targetCurrency;
        }
        unset($current['currency']);
        return $current;
    }

    /** Resolve every setting for a scope from the database. */
    public function resolveAll(?int $countryId = null, ?int $zoneId = null, ?int $storeId = null, ?int $moduleId = null): array
    {
        $country = $countryId ? Country::with('currency')->find($countryId) : null;
        $localCurrency = $country?->currency?->code ?? CurrencyService::BASE;

        $scopes = [['global', 0, CurrencyService::BASE]];
        if ($country) $scopes[] = ['country', $country->id, $localCurrency];
        if ($zoneId && ($zone = Zone::find($zoneId))) {
            foreach ($zone->lineage() as $z) $scopes[] = ['zone', $z->id, $localCurrency];
        }
        if ($storeId) $scopes[] = ['store', $storeId, $localCurrency];

        $rows = BusinessSetting::query()
            ->where(function ($q) use ($scopes) {
                foreach ($scopes as [$type, $id]) $q->orWhere(fn ($w) => $w->where('scope_type', $type)->where('scope_id', $id));
            })
            ->where(fn ($q) => $q->whereNull('module_id')->when($moduleId, fn ($w) => $w->orWhere('module_id', $moduleId)))
            ->get()->groupBy('key');

        $out = [];
        foreach (SettingDefinition::orderBy('sort')->get() as $def) {
            $levels = [];
            foreach ($scopes as [$type, $id, $cur]) {
                $match = fn ($r) => $r->scope_type === $type && (int) $r->scope_id === (int) $id;
                $forKey = $rows->get($def->key, collect());
                $levels[] = [
                    'scope' => $type, 'id' => $id, 'currency' => $cur,
                    'generic' => $forKey->first(fn ($r) => $match($r) && $r->module_id === null)?->only('enabled', 'editable', 'value'),
                    'module' => $moduleId ? $forKey->first(fn ($r) => $match($r) && (int) $r->module_id === $moduleId)?->only('enabled', 'editable', 'value') : null,
                ];
            }
            $out[$def->key] = ['label' => $def->label, 'group' => $def->group, 'type' => $def->type]
                + $this->resolveLevels($def->toArray(), $levels, $localCurrency);
        }
        return $out;
    }

    /**
     * Write an override at one scope. Refuses when a higher level locked the key.
     * @throws \DomainException
     */
    public function write(string $scopeType, int $scopeId, string $key, array $data, ?int $moduleId = null, ?int $userId = null,
        ?int $countryId = null, ?int $zoneId = null): BusinessSetting
    {
        if ($scopeType !== 'global') {
            $resolved = $this->resolveAll($countryId, match ($scopeType) {
                'store' => $zoneId,
                'zone' => Zone::find($scopeId)?->parent_id,
                default => null,
            }, null, $moduleId)[$key] ?? null;
            if ($resolved && ! $resolved['editable'] && $resolved['source'] !== $scopeType) {
                throw new \DomainException("'{$key}' is locked by {$resolved['locked_by']}");
            }
        }

        return DB::transaction(function () use ($scopeType, $scopeId, $key, $data, $moduleId, $userId) {
            $row = BusinessSetting::firstOrNew(['scope_type' => $scopeType, 'scope_id' => $scopeId, 'module_id' => $moduleId, 'key' => $key]);
            $before = $row->exists ? $row->only('enabled', 'editable', 'value') : null;
            $row->fill(array_intersect_key($data, array_flip(['enabled', 'editable', 'value'])) + ['updated_by' => $userId])->save();
            app(AuditService::class)->log("setting.{$key}", $scopeType, $scopeId, $before, $row->only('enabled', 'editable', 'value'), $userId);
            event(new \App\Events\Core\SettingChanged($row));
            return $row;
        });
    }
}
