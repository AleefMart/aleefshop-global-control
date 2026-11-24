<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('core_currencies', function (Blueprint $t) {
            $t->id();
            $t->char('code', 3)->unique();          // ISO 4217
            $t->string('numeric_code', 3)->nullable();
            $t->string('name');
            $t->string('symbol', 16)->nullable();
            $t->unsignedTinyInteger('decimals')->default(2);
            // How many BDT one unit of this currency is worth. BDT is the platform base (=1).
            $t->decimal('rate_to_bdt', 20, 8)->default(1);
            $t->boolean('is_active')->default(false);
            $t->timestamp('rate_updated_at')->nullable();
            $t->timestamps();
        });

        Schema::create('core_languages', function (Blueprint $t) {
            $t->id();
            $t->string('code', 8)->unique();        // ISO 639-1
            $t->string('name');
            $t->string('native_name')->nullable();
            $t->boolean('rtl')->default(false);
            $t->boolean('is_active')->default(false);
            $t->timestamps();
        });

        Schema::create('core_countries', function (Blueprint $t) {
            $t->id();
            $t->char('iso2', 2)->unique();          // ISO 3166-1 alpha-2
            $t->char('iso3', 3)->unique();
            $t->string('numeric_code', 3)->nullable();
            $t->string('name');
            $t->foreignId('currency_id')->nullable()->constrained('core_currencies')->nullOnDelete();
            $t->string('default_language', 8)->default('en');
            $t->string('timezone')->nullable();
            $t->string('phone_code', 8)->nullable();
            $t->string('level1_label')->default('State');   // Division / Emirate / Province
            $t->string('level2_label')->default('City');    // District / City
            $t->enum('status', ['disabled', 'pilot', 'live', 'paused'])->default('disabled');
            $t->timestamps();
            $t->index('status');
        });

        Schema::create('core_country_language', function (Blueprint $t) {
            $t->foreignId('country_id')->constrained('core_countries')->cascadeOnDelete();
            $t->foreignId('language_id')->constrained('core_languages')->cascadeOnDelete();
            $t->primary(['country_id', 'language_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('core_country_language');
        Schema::dropIfExists('core_countries');
        Schema::dropIfExists('core_languages');
        Schema::dropIfExists('core_currencies');
    }
};
