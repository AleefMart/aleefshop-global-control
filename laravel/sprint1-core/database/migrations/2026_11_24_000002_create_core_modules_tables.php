<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('core_business_modules', function (Blueprint $t) {
            $t->id();
            $t->string('slug')->unique();           // grocery, restaurant, pharmacy...
            $t->string('name');
            $t->string('icon')->nullable();
            $t->text('description')->nullable();
            $t->json('features')->nullable();       // feature keys shown in the store workspace
            $t->boolean('is_default')->default(false); // shipped with the platform, cannot be deleted
            $t->boolean('is_active')->default(true);
            $t->unsignedInteger('sort')->default(0);
            $t->timestamps();
        });

        Schema::create('core_country_module', function (Blueprint $t) {
            $t->foreignId('country_id')->constrained('core_countries')->cascadeOnDelete();
            $t->foreignId('module_id')->constrained('core_business_modules')->cascadeOnDelete();
            $t->boolean('is_enabled')->default(true);
            $t->primary(['country_id', 'module_id']);
        });

        Schema::create('core_store_categories', function (Blueprint $t) {
            $t->id();
            $t->foreignId('module_id')->constrained('core_business_modules')->cascadeOnDelete();
            $t->foreignId('parent_id')->nullable()->constrained('core_store_categories')->nullOnDelete();
            $t->string('slug');
            $t->string('name');
            $t->decimal('default_commission', 5, 2)->nullable(); // % ; null = module/plan default
            $t->boolean('is_active')->default(true);
            $t->timestamps();
            $t->unique(['module_id', 'slug']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('core_store_categories');
        Schema::dropIfExists('core_country_module');
        Schema::dropIfExists('core_business_modules');
    }
};
