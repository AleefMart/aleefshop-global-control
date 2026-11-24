@extends('core.layout')
@section('title', 'Zones' . ($country ? ' — '.$country->name : ''))
@section('content')
@include('core.partials.scope')
@if($country)
<details class="mb-5 rounded-xl border border-emerald-800 bg-slate-900">
  <summary class="cursor-pointer p-3 font-semibold text-emerald-300">+ New zone in {{ $country->name }}</summary>
  <form method="post" action="{{ route('core.zones.store') }}" class="grid gap-3 border-t border-slate-800 p-3 text-sm md:grid-cols-3">@csrf
    <input type="hidden" name="country_id" value="{{ $country->id }}">
    <select name="type" class="rounded-lg bg-slate-800 px-3 py-2"><option value="business">Business zone</option><option value="region">{{ $country->level1_label }}</option><option value="city">{{ $country->level2_label }}</option><option value="area">Area</option></select>
    <input name="name" required placeholder="Zone name" class="rounded-lg bg-slate-800 px-3 py-2">
    <select name="parent_id" class="rounded-lg bg-slate-800 px-3 py-2"><option value="">No parent</option>@foreach($parents as $p)<option value="{{ $p->id }}">{{ ucfirst($p->type) }} · {{ $p->name }}</option>@endforeach</select>
    <input name="center_lat" placeholder="Center lat" class="rounded-lg bg-slate-800 px-3 py-2">
    <input name="center_lng" placeholder="Center lng" class="rounded-lg bg-slate-800 px-3 py-2">
    <input name="radius_km" placeholder="Radius km" class="rounded-lg bg-slate-800 px-3 py-2">
    <button class="rounded-lg bg-emerald-600 px-4 py-2 font-semibold md:w-40">Create zone</button>
  </form>
</details>
@else<p class="mb-4 text-sm text-slate-400">Pick a country to create zones.</p>@endif
<div class="overflow-x-auto rounded-xl border border-slate-800"><table class="w-full text-sm">
  <thead class="bg-slate-900 text-slate-400"><tr><th class="p-2 text-start">Name</th><th class="p-2 text-start">Type</th><th class="p-2 text-start">Parent</th><th class="p-2 text-start">Radius</th><th class="p-2 text-start">Active</th></tr></thead>
  <tbody>@forelse($list as $z)<tr class="border-t border-slate-800"><td class="p-2">{{ $z->name }}</td><td class="p-2">{{ $z->type }}</td><td class="p-2">{{ $z->parent?->name }}</td><td class="p-2">{{ $z->radius_km ? $z->radius_km.' km' : '—' }}</td><td class="p-2">{{ $z->is_active ? 'Yes' : 'No' }}</td></tr>
  @empty<tr><td colspan="5" class="p-4 text-slate-500">No zones.</td></tr>@endforelse</tbody></table></div>
<div class="mt-4">{{ $list->links() }}</div>
@endsection
