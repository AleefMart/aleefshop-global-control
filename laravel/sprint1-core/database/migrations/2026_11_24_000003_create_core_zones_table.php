<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('core_zones', function (Blueprint $t) {
            $t->id();
            $t->foreignId('country_id')->constrained('core_countries')->cascadeOnDelete();
            $t->foreignId('parent_id')->nullable()->constrained('core_zones')->nullOnDelete();
            // region = Division/State, city = District/City, area = neighbourhood, business = delivery zone
            $t->enum('type', ['region', 'city', 'area', 'business']);
            $t->string('name');
            $t->string('code')->nullable();
            $t->decimal('center_lat', 10, 7)->nullable();
            $t->decimal('center_lng', 10, 7)->nullable();
            $t->decimal('radius_km', 8, 2)->nullable();   // circle zones
            $t->json('polygon')->nullable();              // [[lat,lng],...] polygon zones
            $t->boolean('is_active')->default(true);
            $t->timestamps();
            $t->index(['country_id', 'type']);
        });

        // Per-admin country authorisation (fixes "any admin can pick any country").
        Schema::create('core_admin_countries', function (Blueprint $t) {
            $t->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $t->foreignId('country_id')->constrained('core_countries')->cascadeOnDelete();
            $t->primary(['user_id', 'country_id']);
        });

        Schema::table('users', function (Blueprint $t) {
            if (! Schema::hasColumn('users', 'core_role')) {
                // master | country_admin | store_admin | none
                $t->string('core_role', 20)->default('none')->index();
            }
            if (! Schema::hasColumn('users', 'core_store_id')) {
                $t->unsignedBigInteger('core_store_id')->nullable()->index();
            }
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('core_admin_countries');
        Schema::dropIfExists('core_zones');
        Schema::table('users', fn (Blueprint $t) => $t->dropColumn(['core_role', 'core_store_id']));
    }
};
