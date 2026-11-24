<?php

use App\Http\Controllers\Admin\Core\CoreAdminController as A;
use Illuminate\Support\Facades\Route;

Route::get('/', [A::class, 'dashboard'])->name('dashboard');
Route::get('countries', [A::class, 'countries'])->name('countries');
Route::post('countries/{country}', [A::class, 'updateCountry'])->name('countries.update');
Route::get('modules', [A::class, 'modules'])->name('modules');
Route::post('modules', [A::class, 'storeModule'])->name('modules.store');
Route::post('modules/{module}/categories', [A::class, 'storeCategory'])->name('modules.categories.store');
Route::get('zones', [A::class, 'zones'])->name('zones');
Route::post('zones', [A::class, 'storeZone'])->name('zones.store');
Route::get('settings', [A::class, 'settings'])->name('settings');
Route::post('settings', [A::class, 'saveSetting'])->name('settings.save');
Route::get('policies', [A::class, 'policies'])->name('policies');
Route::post('policies', [A::class, 'savePolicy'])->name('policies.save');
Route::get('taxes', [A::class, 'taxes'])->name('taxes');
Route::post('taxes', [A::class, 'storeTax'])->name('taxes.store');
