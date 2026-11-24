<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('core_setting_definitions', function (Blueprint $t) {
            $t->id();
            $t->string('key')->unique();
            $t->string('label');
            $t->string('group')->default('common');   // common | checkout | delivery | rules | rewards
            $t->enum('type', ['toggle', 'money', 'percent', 'days', 'number', 'text']);
            $t->json('default_value')->nullable();    // money defaults are BDT
            $t->text('help')->nullable();
            $t->unsignedInteger('sort')->default(0);
            $t->timestamps();
        });

        // One row per override. Lower levels win unless a higher level set editable=false.
        Schema::create('core_business_settings', function (Blueprint $t) {
            $t->id();
            $t->enum('scope_type', ['global', 'country', 'zone', 'store']);
            $t->unsignedBigInteger('scope_id')->default(0);  // 0 for global
            $t->foreignId('module_id')->nullable()->constrained('core_business_modules')->cascadeOnDelete();
            $t->string('key');
            $t->boolean('enabled')->default(true);
            $t->boolean('editable')->default(true);           // false = locks every lower level
            $t->json('value')->nullable();                    // money in the scope's local currency
            $t->foreignId('updated_by')->nullable()->constrained('users')->nullOnDelete();
            $t->timestamps();
            $t->unique(['scope_type', 'scope_id', 'module_id', 'key'], 'core_bs_unique');
            $t->index('key');
        });

        Schema::create('core_audit_logs', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $t->string('action');
            $t->string('scope_type', 20);
            $t->unsignedBigInteger('scope_id')->default(0);
            $t->json('before')->nullable();
            $t->json('after')->nullable();
            $t->timestamp('created_at')->useCurrent();
            $t->index(['scope_type', 'scope_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('core_audit_logs');
        Schema::dropIfExists('core_business_settings');
        Schema::dropIfExists('core_setting_definitions');
    }
};
