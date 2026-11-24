<?php

namespace Tests\Unit\Core;

use App\Services\Core\CurrencyService;
use App\Services\Core\SettingResolver;
use App\Services\Core\TaxService;
use App\Services\Core\ZoneService;
use PHPUnit\Framework\TestCase;

class CoreRulesTest extends TestCase
{
    private function fx(): CurrencyService { return new CurrencyService(['BDT' => 1, 'AED' => 33.22, 'USD' => 122]); }

    public function test_conversion_goes_through_bdt(): void
    {
        $this->assertSame(3322.0, $this->fx()->convert(100, 'AED', 'BDT'));
        $this->assertSame(27.23, $this->fx()->convert(100, 'AED', 'USD')); // 3322 / 122
    }

    public function test_one_unit_is_100_points(): void
    {
        $this->assertSame(100, $this->fx()->amountToPoints(1));
        $this->assertSame(2.5, $this->fx()->pointsToAmount(250));
    }

    public function test_points_keep_real_value_across_countries(): void
    {
        // 3322 BDT-points = 33.22 BDT = 1 AED = 100 AED-points
        $this->assertSame(100, $this->fx()->convertPoints(3322, 'BDT', 'AED'));
    }

    private function resolver(): SettingResolver { return new SettingResolver($this->fx()); }

    public function test_country_overrides_global(): void
    {
        $r = $this->resolver()->resolveLevels(['type' => 'toggle'], [
            ['scope' => 'global', 'id' => 0, 'currency' => 'BDT', 'generic' => ['enabled' => true, 'editable' => true]],
            ['scope' => 'country', 'id' => 1, 'currency' => 'BDT', 'generic' => ['enabled' => false, 'editable' => true]],
        ], 'BDT');
        $this->assertFalse($r['enabled']);
        $this->assertSame('country', $r['source']);
    }

    public function test_locked_global_blocks_country_zone_and_store(): void
    {
        $r = $this->resolver()->resolveLevels(['type' => 'toggle'], [
            ['scope' => 'global', 'id' => 0, 'currency' => 'BDT', 'generic' => ['enabled' => true, 'editable' => false]],
            ['scope' => 'country', 'id' => 1, 'currency' => 'BDT', 'generic' => ['enabled' => false, 'editable' => true]],
            ['scope' => 'store', 'id' => 9, 'currency' => 'BDT', 'generic' => ['enabled' => false, 'editable' => true]],
        ], 'BDT');
        $this->assertTrue($r['enabled']);
        $this->assertTrue($r['locked']);
        $this->assertSame('global', $r['locked_by']);
    }

    public function test_zone_beats_country_and_store_beats_zone(): void
    {
        $lv = [
            ['scope' => 'global', 'id' => 0, 'currency' => 'BDT', 'generic' => ['enabled' => true, 'editable' => true, 'value' => ['amount' => 60]]],
            ['scope' => 'country', 'id' => 1, 'currency' => 'BDT', 'generic' => ['enabled' => true, 'editable' => true, 'value' => ['amount' => 50]]],
            ['scope' => 'zone', 'id' => 4, 'currency' => 'BDT', 'generic' => ['enabled' => true, 'editable' => true, 'value' => ['amount' => 40]]],
        ];
        $this->assertSame(40.0, $this->resolver()->resolveLevels(['type' => 'money'], $lv, 'BDT')['value']['amount']);
        $lv[] = ['scope' => 'store', 'id' => 9, 'currency' => 'BDT', 'generic' => ['enabled' => true, 'editable' => true, 'value' => ['amount' => 0]]];
        $this->assertSame(0.0, $this->resolver()->resolveLevels(['type' => 'money'], $lv, 'BDT')['value']['amount']);
    }

    public function test_global_money_is_converted_from_bdt_to_local(): void
    {
        $r = $this->resolver()->resolveLevels(['type' => 'money'], [
            ['scope' => 'global', 'id' => 0, 'currency' => 'BDT', 'generic' => ['enabled' => true, 'editable' => true, 'value' => ['amount' => 3322]]],
        ], 'AED');
        $this->assertSame(100.0, $r['value']['amount']);
        $this->assertSame('AED', $r['value']['currency']);
    }

    public function test_module_row_beats_generic_row_at_same_level(): void
    {
        $r = $this->resolver()->resolveLevels(['type' => 'toggle'], [
            ['scope' => 'country', 'id' => 1, 'currency' => 'BDT', 'generic' => ['enabled' => true, 'editable' => true],
                'module' => ['enabled' => false, 'editable' => true]],
        ], 'BDT');
        $this->assertFalse($r['enabled']);
    }

    public function test_most_specific_tax_rule_wins(): void
    {
        $rules = [['id' => 1, 'rate' => 7.5, 'priority' => 0], ['id' => 2, 'rate' => 5, 'module_id' => 2, 'priority' => 0]];
        $this->assertSame(2, (new TaxService)->pick($rules, null, 2, null, '2026-11-24')['id']);
        $this->assertSame(1, (new TaxService)->pick($rules, null, 1, null, '2026-11-24')['id']);
    }

    public function test_inclusive_and_exclusive_vat(): void
    {
        $this->assertSame(['net' => 100.0, 'tax' => 7.5, 'gross' => 107.5], (new TaxService)->compute(100, 7.5, false));
        $this->assertSame(['net' => 100.0, 'tax' => 5.0, 'gross' => 105.0], (new TaxService)->compute(105, 5, true));
    }

    public function test_circle_zone_contains_nearby_point_only(): void
    {
        $z = ['center_lat' => 23.7925, 'center_lng' => 90.4078, 'radius_km' => 5];
        $this->assertTrue(ZoneService::contains($z, 23.78, 90.41));
        $this->assertFalse(ZoneService::contains($z, 24.89, 91.86)); // Sylhet
    }
}
