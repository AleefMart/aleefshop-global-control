<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('core_policies', function (Blueprint $t) {
            $t->id();
            $t->enum('scope_type', ['global', 'country', 'zone', 'store']);
            $t->unsignedBigInteger('scope_id')->default(0);
            // privacy | terms | return | refund | shipping | seller | cookie | prohibited_items ...
            $t->string('type', 40);
            $t->string('locale', 8)->default('en');
            $t->string('title');
            $t->longText('body');
            $t->unsignedInteger('version')->default(1);
            $t->enum('status', ['draft', 'published', 'archived'])->default('draft');
            $t->boolean('editable_below')->default(true);   // false = lower scopes must use this text
            $t->timestamp('published_at')->nullable();
            $t->foreignId('updated_by')->nullable()->constrained('users')->nullOnDelete();
            $t->timestamps();
            $t->index(['type', 'scope_type', 'scope_id', 'locale', 'status'], 'core_pol_lookup');
        });

        Schema::create('core_tax_rules', function (Blueprint $t) {
            $t->id();
            $t->foreignId('country_id')->constrained('core_countries')->cascadeOnDelete();
            $t->foreignId('zone_id')->nullable()->constrained('core_zones')->cascadeOnDelete();
            $t->foreignId('module_id')->nullable()->constrained('core_business_modules')->cascadeOnDelete();
            $t->foreignId('category_id')->nullable()->constrained('core_store_categories')->cascadeOnDelete();
            $t->string('name');                    // VAT, GST, Service charge...
            $t->decimal('rate', 6, 3);             // percent
            $t->boolean('inclusive')->default(false); // price already contains tax
            $t->integer('priority')->default(0);
            $t->boolean('is_active')->default(true);
            $t->date('starts_on')->nullable();
            $t->date('ends_on')->nullable();
            $t->timestamps();
        });

        Schema::create('core_translations', function (Blueprint $t) {
            $t->id();
            $t->char('source_hash', 64);
            $t->string('source_lang', 8)->nullable();
            $t->string('target_lang', 8);
            $t->text('translated');
            $t->timestamps();
            $t->unique(['source_hash', 'target_lang']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('core_translations');
        Schema::dropIfExists('core_tax_rules');
        Schema::dropIfExists('core_policies');
    }
};
