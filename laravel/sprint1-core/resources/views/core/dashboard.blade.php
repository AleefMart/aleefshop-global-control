@extends('core.layout')
@section('title', 'Core dashboard' . (isset($country) && $country ? ' — '.$country->name : ''))
@section('content')
<div class="grid grid-cols-2 gap-3 md:grid-cols-6">
  @foreach(['countries_live' => 'Live countries', 'countries_total' => 'ISO countries', 'currencies' => 'Active currencies', 'modules' => 'Business modules', 'zones' => 'Zones', 'policies' => 'Published policies'] as $k => $l)
    <div class="rounded-xl border border-slate-800 bg-slate-900 p-4"><div class="text-xs text-slate-400">{{ $l }}</div><div class="font-display text-2xl font-bold">{{ number_format($stats[$k]) }}</div></div>
  @endforeach
</div>
<h2 class="mb-2 mt-6 font-display text-lg">Recent changes</h2>
<div class="overflow-x-auto rounded-xl border border-slate-800"><table class="w-full text-sm">
  <thead class="bg-slate-900 text-slate-400"><tr><th class="p-2 text-start">When</th><th class="p-2 text-start">Action</th><th class="p-2 text-start">Scope</th></tr></thead>
  <tbody>@forelse($audit as $a)<tr class="border-t border-slate-800"><td class="p-2">{{ $a->created_at->diffForHumans() }}</td><td class="p-2">{{ $a->action }}</td><td class="p-2">{{ $a->scope_type }} #{{ $a->scope_id }}</td></tr>
  @empty<tr><td colspan="3" class="p-4 text-slate-500">No changes yet.</td></tr>@endforelse</tbody>
</table></div>
@endsection
