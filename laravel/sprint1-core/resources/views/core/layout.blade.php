<!doctype html>
<html lang="{{ app()->getLocale() }}" dir="{{ ($coreRtl ?? false) ? 'rtl' : 'ltr' }}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>@yield('title', 'Core') — AleefShop Master Admin</title>
{{-- Production: move to Vite (resources/css/app.css). CDN keeps Sprint 1 drop-in. --}}
<script src="https://cdn.tailwindcss.com"></script>
<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&family=Hind+Siliguri:wght@400;600&display=swap" rel="stylesheet">
<style>body{font-family:'Hind Siliguri',sans-serif}.font-display{font-family:'Space Grotesk',sans-serif}</style>
</head>
<body class="min-h-screen bg-slate-950 text-slate-100">
@php
  $role = auth()->user()->core_role ?? 'none';
  $menu = [
    ['core.dashboard', 'Dashboard', ['master','country_admin','store_admin']],
    ['core.countries', 'Countries & currency', ['master']],
    ['core.modules', 'Business modules', ['master']],
    ['core.zones', 'Zones', ['master','country_admin']],
    ['core.settings', 'Business settings', ['master','country_admin','store_admin']],
    ['core.policies', 'Policies', ['master','country_admin','store_admin']],
    ['core.taxes', 'Tax / VAT', ['master','country_admin']],
  ];
@endphp
<div class="flex min-h-screen flex-col md:flex-row">
  <aside class="border-b border-slate-800 bg-slate-900 md:w-60 md:border-b-0 md:border-e">
    <div class="p-4 font-display text-lg font-bold text-emerald-400">AleefShop <span class="text-amber-400">Core</span></div>
    <nav class="flex gap-1 overflow-x-auto px-2 pb-2 md:flex-col">
      @foreach($menu as [$route, $label, $roles])
        @if(in_array($role, $roles, true))
          <a href="{{ route($route, request()->only('country','zone','module','store')) }}"
             class="whitespace-nowrap rounded-lg px-3 py-2 text-sm {{ request()->routeIs($route) ? 'bg-emerald-500/15 text-emerald-300' : 'text-slate-300 hover:bg-slate-800' }}">{{ $label }}</a>
        @endif
      @endforeach
    </nav>
  </aside>
  <main class="flex-1 p-4 md:p-6">
    @if(session('ok'))<div class="mb-4 rounded-lg border border-emerald-700 bg-emerald-900/40 p-3 text-sm">{{ session('ok') }}</div>@endif
    @if($errors->any())<div class="mb-4 rounded-lg border border-rose-700 bg-rose-900/40 p-3 text-sm">{{ $errors->first() }}</div>@endif
    <h1 class="mb-4 font-display text-2xl font-bold">@yield('title')</h1>
    @yield('content')
  </main>
</div>
</body>
</html>
