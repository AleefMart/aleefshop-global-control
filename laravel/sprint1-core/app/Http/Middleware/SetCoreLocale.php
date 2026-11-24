<?php

namespace App\Http\Middleware;

use App\Models\Core\Language;
use Closure;
use Illuminate\Http\Request;

/** Locale: ?lang= > X-Locale header > session > Accept-Language > country default > en. */
class SetCoreLocale
{
    public function handle(Request $request, Closure $next)
    {
        $active = cache()->remember('core.active_langs', 600, fn () => Language::where('is_active', true)->pluck('rtl', 'code')->all());
        $candidates = array_filter([$request->query('lang'), $request->header('X-Locale'),
            $request->hasSession() ? $request->session()->get('locale') : null, $request->getPreferredLanguage(array_keys($active) ?: ['en'])]);
        $locale = collect($candidates)->map(fn ($l) => strtolower(substr($l, 0, 2)))->first(fn ($l) => isset($active[$l])) ?? 'en';
        app()->setLocale($locale);
        if ($request->hasSession() && $request->query('lang')) $request->session()->put('locale', $locale);
        view()->share('coreRtl', (bool) ($active[$locale] ?? false));
        $response = $next($request);
        $response->headers->set('Content-Language', $locale);
        return $response;
    }
}
