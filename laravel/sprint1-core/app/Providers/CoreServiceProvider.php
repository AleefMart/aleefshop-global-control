<?php

namespace App\Providers;

use App\Events\Core\PolicyPublished;
use App\Notifications\Core\PolicyPublishedNotification;
use App\Policies\Core\CoreAccessPolicy;
use App\Services\Core\CurrencyService;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;

/** Register in bootstrap/providers.php (Laravel 11/12). */
class CoreServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(CurrencyService::class, fn () => new CurrencyService());
    }

    public function boot(): void
    {
        foreach (['manageGlobal', 'manageCountry', 'manageStore', 'manageScope'] as $ability) {
            Gate::define($ability, [CoreAccessPolicy::class, $ability]);
        }

        Event::listen(PolicyPublished::class, function (PolicyPublished $e) {
            $p = $e->policy;
            $users = \App\Models\User::query()->where('core_role', 'store_admin')
                ->when($p->scope_type === 'store', fn ($q) => $q->where('core_store_id', $p->scope_id))
                ->when($p->scope_type === 'global', fn ($q) => $q) // all store admins
                ->limit(5000)->get();
            if ($p->scope_type !== 'country' && $p->scope_type !== 'zone') Notification::send($users, new PolicyPublishedNotification($p));
        });

        Route::middleware(['api', \App\Http\Middleware\SetCoreLocale::class])->prefix('api/v1/core')->group(base_path('routes/core_api.php'));
        Route::middleware(['web', 'auth', \App\Http\Middleware\SetCoreLocale::class])->prefix('admin/core')->name('core.')->group(base_path('routes/core_web.php'));
    }
}
