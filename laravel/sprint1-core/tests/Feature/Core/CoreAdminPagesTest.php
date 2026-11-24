<?php

namespace Tests\Feature\Core;

use App\Models\User;
use Database\Seeders\CoreSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CoreAdminPagesTest extends TestCase
{
    use RefreshDatabase;

    public function test_every_admin_page_renders_for_master(): void
    {
        $this->seed(CoreSeeder::class);
        $u = User::factory()->create(['core_role' => 'master']);
        foreach (['', '/countries', '/modules', '/zones?country=BD', '/settings?country=BD&module=restaurant', '/settings?country=AE', '/policies?country=BD', '/taxes?country=BD'] as $p) {
            $this->actingAs($u)->get('/admin/core'.$p)->assertOk();
        }
    }

    public function test_master_creates_zone_and_store_category_from_admin(): void
    {
        $this->seed(CoreSeeder::class);
        $u = User::factory()->create(['core_role' => 'master']);
        $bd = \App\Models\Core\Country::where('iso2', 'BD')->value('id');
        $this->actingAs($u)->post('/admin/core/zones', ['country_id' => $bd, 'type' => 'business', 'name' => 'Zindabazar 3 km', 'center_lat' => 24.89, 'center_lng' => 91.87, 'radius_km' => 3])->assertRedirect();
        $this->assertDatabaseHas('core_zones', ['name' => 'Zindabazar 3 km']);
        $m = \App\Models\Core\BusinessModule::where('slug', 'grocery')->first();
        $this->actingAs($u)->post("/admin/core/modules/{$m->id}/categories", ['name' => 'Baby store'])->assertRedirect();
        $this->assertDatabaseHas('core_store_categories', ['module_id' => $m->id, 'slug' => 'baby-store']);
    }

    public function test_store_admin_cannot_open_country_page_actions(): void
    {
        $this->seed(CoreSeeder::class);
        $u = User::factory()->create(['core_role' => 'store_admin', 'core_store_id' => 5]);
        $this->actingAs($u)->get('/admin/core/zones?country=BD')->assertForbidden();
    }
}
