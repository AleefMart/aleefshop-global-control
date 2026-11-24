<?php

use App\Http\Controllers\Api\V1\Core as C;
use Illuminate\Support\Facades\Route;

// Public reads (web storefront + Flutter)
Route::middleware('throttle:120,1')->group(function () {
    Route::get('countries', [C\CountryController::class, 'index']);
    Route::get('countries/{country:iso2}', [C\CountryController::class, 'show']);
    Route::get('currencies', [C\CountryController::class, 'currencies']);
    Route::get('convert', [C\CurrencyToolsController::class, 'convert']);
    Route::get('points/convert', [C\CurrencyToolsController::class, 'points']);
    Route::get('modules', [C\BusinessModuleController::class, 'index']);
    Route::get('modules/{module:slug}', [C\BusinessModuleController::class, 'show']);
    Route::get('zones', [C\ZoneController::class, 'index']);
    Route::get('zones/locate', [C\ZoneController::class, 'locate']);
    Route::get('policies/effective/{type}', [C\PolicyController::class, 'effective']);
    Route::get('tax/quote', [C\TaxRuleController::class, 'quote']);
    Route::get('settings/resolve', [C\SettingController::class, 'resolve']);
    Route::get('languages', [C\TranslationController::class, 'languages']);
});

// Translation costs money per character: signed-in users only, tighter throttle.
Route::middleware(['auth:sanctum', 'throttle:30,1'])->group(function () {
    Route::post('translate/detect', [C\TranslationController::class, 'detect']);
    Route::post('translate', [C\TranslationController::class, 'translate']);
});

// Admin writes — every action is re-checked by CoreAccessPolicy gates.
Route::middleware('auth:sanctum')->group(function () {
    Route::patch('countries/{country:iso2}', [C\CountryController::class, 'update']);
    Route::patch('currencies/{currency:code}', [C\CountryController::class, 'updateRate']);
    Route::post('modules', [C\BusinessModuleController::class, 'store']);
    Route::patch('modules/{module:slug}', [C\BusinessModuleController::class, 'update']);
    Route::delete('modules/{module:slug}', [C\BusinessModuleController::class, 'destroy']);
    Route::post('modules/{module:slug}/categories', [C\BusinessModuleController::class, 'storeCategory']);
    Route::post('zones', [C\ZoneController::class, 'store']);
    Route::patch('zones/{zone}', [C\ZoneController::class, 'update']);
    Route::delete('zones/{zone}', [C\ZoneController::class, 'destroy']);
    Route::get('settings/definitions', [C\SettingController::class, 'definitions']);
    Route::put('settings', [C\SettingController::class, 'upsert']);
    Route::get('policies', [C\PolicyController::class, 'index']);
    Route::post('policies', [C\PolicyController::class, 'store']);
    Route::patch('policies/{policy}', [C\PolicyController::class, 'update']);
    Route::post('policies/{policy}/publish', [C\PolicyController::class, 'publish']);
    Route::get('tax-rules', [C\TaxRuleController::class, 'index']);
    Route::post('tax-rules', [C\TaxRuleController::class, 'store']);
    Route::put('tax-rules/{taxRule}', [C\TaxRuleController::class, 'update']);
    Route::delete('tax-rules/{taxRule}', [C\TaxRuleController::class, 'destroy']);
});
