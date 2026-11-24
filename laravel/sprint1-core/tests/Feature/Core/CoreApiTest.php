<?php

namespace Tests\Feature\Core;

use App\Models\Core\Country;
use App\Models\User;
use Database\Seeders\CoreSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class CoreApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(CoreSeeder::class);
    }

    private function user(string $role, array $countries = []): User
    {
        $u = User::factory()->create(['core_role' => $role]);
        foreach ($countries as $iso) DB::table('core_admin_countries')->insert(['user_id' => $u->id, 'country_id' => Country::where('iso2', $iso)->value('id')]);
        return $u;
    }

    public function test_all_iso_countries_and_20_modules_are_seeded(): void
    {
        $this->assertGreaterThanOrEqual(249, Country::count());
        $this->getJson('/api/v1/core/modules?per_page=50')->assertOk()->assertJsonPath('success', true)->assertJsonPath('meta.total', 20);
    }

    public function test_standard_envelope_with_pagination(): void
    {
        $this->getJson('/api/v1/core/countries?status=live&per_page=5')->assertOk()
            ->assertJsonStructure(['success', 'message', 'data', 'meta' => ['page', 'per_page', 'total', 'last_page'], 'errors']);
    }

    public function test_country_admin_cannot_touch_another_country(): void
    {
        $u = $this->user('country_admin', ['BD']);
        $ae = Country::where('iso2', 'AE')->value('id');
        $this->actingAs($u, 'sanctum')->putJson('/api/v1/core/settings', ['scope_type' => 'country', 'scope_id' => $ae, 'country_id' => $ae, 'key' => 'cod', 'enabled' => false])
            ->assertForbidden();
    }

    public function test_global_lock_blocks_country_write(): void
    {
        $m = $this->user('master');
        $bd = Country::where('iso2', 'BD')->value('id');
        $this->actingAs($m, 'sanctum')->putJson('/api/v1/core/settings', ['scope_type' => 'global', 'scope_id' => 0, 'key' => 'cod', 'enabled' => true, 'editable' => false])->assertOk();
        $this->actingAs($this->user('country_admin', ['BD']), 'sanctum')
            ->putJson('/api/v1/core/settings', ['scope_type' => 'country', 'scope_id' => $bd, 'country_id' => $bd, 'key' => 'cod', 'enabled' => false])
            ->assertStatus(423);
    }

    public function test_country_override_does_not_change_global(): void
    {
        $m = $this->user('master');
        $bd = Country::where('iso2', 'BD')->value('id');
        $this->actingAs($m, 'sanctum')->putJson('/api/v1/core/settings', ['scope_type' => 'country', 'scope_id' => $bd, 'country_id' => $bd, 'key' => 'min_order', 'value' => ['amount' => 500]])->assertOk();
        $this->assertSame(300, $this->getJson('/api/v1/core/settings/resolve')->json('data.min_order.value.amount'));
        $this->assertEquals(500, $this->getJson("/api/v1/core/settings/resolve?country_id=$bd")->json('data.min_order.value.amount'));
    }

    public function test_only_master_creates_business_module_with_categories(): void
    {
        $payload = ['name' => 'Pet Care ERP', 'categories' => ['Pet shop', 'Vet clinic']];
        $this->actingAs($this->user('country_admin', ['BD']), 'sanctum')->postJson('/api/v1/core/modules', $payload)->assertForbidden();
        $this->actingAs($this->user('master'), 'sanctum')->postJson('/api/v1/core/modules', $payload)->assertCreated()
            ->assertJsonPath('data.slug', 'pet-care-erp')->assertJsonCount(2, 'data.categories');
    }

    public function test_publishing_policy_archives_previous_version(): void
    {
        $m = $this->user('master');
        $this->actingAs($m, 'sanctum')->postJson('/api/v1/core/policies', ['scope_type' => 'global', 'scope_id' => 0, 'type' => 'privacy', 'locale' => 'en',
            'title' => 'Privacy v2', 'body' => 'New text', 'publish' => true])->assertCreated()->assertJsonPath('data.version', 2);
        $this->getJson('/api/v1/core/policies/effective/privacy?locale=en')->assertJsonPath('data.title', 'Privacy v2');
    }

    public function test_bd_restaurant_vat_quote(): void
    {
        $bd = Country::where('iso2', 'BD')->value('id');
        $rest = DB::table('core_business_modules')->where('slug', 'restaurant')->value('id');
        $this->getJson("/api/v1/core/tax/quote?country_id=$bd&amount=1000&module_id=$rest")->assertJsonPath('data.tax', 50);
        $this->getJson("/api/v1/core/tax/quote?country_id=$bd&amount=1000")->assertJsonPath('data.tax', 75);
    }
}
