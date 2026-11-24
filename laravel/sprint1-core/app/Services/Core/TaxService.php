<?php

namespace App\Services\Core;

use App\Models\Core\TaxRule;

/**
 * Picks the most specific active tax rule (category > module > zone > country) and computes tax.
 * Inclusive: tax = gross * r / (100 + r). Exclusive: tax = net * r / 100.
 */
class TaxService
{
    public static function specificity(array $rule): int
    {
        return (! empty($rule['category_id']) ? 8 : 0) + (! empty($rule['module_id']) ? 4 : 0) + (! empty($rule['zone_id']) ? 2 : 0);
    }

    /** @param array<int,array> $rules */
    public function pick(array $rules, ?int $zoneId = null, ?int $moduleId = null, ?int $categoryId = null, ?string $date = null): ?array
    {
        $date ??= now()->toDateString();
        $ok = array_filter($rules, fn ($r) => ($r['is_active'] ?? true)
            && (empty($r['zone_id']) || (int) $r['zone_id'] === $zoneId)
            && (empty($r['module_id']) || (int) $r['module_id'] === $moduleId)
            && (empty($r['category_id']) || (int) $r['category_id'] === $categoryId)
            && (empty($r['starts_on']) || substr((string) $r['starts_on'], 0, 10) <= $date)
            && (empty($r['ends_on']) || substr((string) $r['ends_on'], 0, 10) >= $date));
        usort($ok, fn ($a, $b) => [self::specificity($b), $b['priority'] ?? 0] <=> [self::specificity($a), $a['priority'] ?? 0]);
        return $ok[0] ?? null;
    }

    public function compute(float $amount, float $rate, bool $inclusive, int $decimals = 2): array
    {
        if ($inclusive) {
            $tax = round($amount * $rate / (100 + $rate), $decimals);
            return ['net' => round($amount - $tax, $decimals), 'tax' => $tax, 'gross' => round($amount, $decimals)];
        }
        $tax = round($amount * $rate / 100, $decimals);
        return ['net' => round($amount, $decimals), 'tax' => $tax, 'gross' => round($amount + $tax, $decimals)];
    }

    public function quote(int $countryId, float $amount, ?int $zoneId = null, ?int $moduleId = null, ?int $categoryId = null): array
    {
        $rules = TaxRule::where('country_id', $countryId)->get()->map->toArray()->all();
        $rule = $this->pick($rules, $zoneId, $moduleId, $categoryId);
        if (! $rule) return ['rule' => null, 'net' => $amount, 'tax' => 0.0, 'gross' => $amount];
        return ['rule' => ['id' => $rule['id'], 'name' => $rule['name'], 'rate' => $rule['rate'], 'inclusive' => $rule['inclusive']]]
            + $this->compute($amount, (float) $rule['rate'], (bool) $rule['inclusive']);
    }
}
