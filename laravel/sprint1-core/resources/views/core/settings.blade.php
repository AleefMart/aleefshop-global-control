@extends('core.layout')
@section('title', 'Business settings — ' . ucfirst($scopeType))
@section('content')
@php($withStore = true)
@include('core.partials.scope')
<p class="mb-4 text-sm text-slate-400">Order: Global → Country → Zone → Store. A level with “Editable” off locks every level below it. Money at Global is in BDT and shown here in {{ $country?->currency?->code ?? 'BDT' }}.</p>
@php($scopeId = match($scopeType) { 'store' => $store, 'zone' => $zone?->id, 'country' => $country?->id, default => 0 })
<div class="grid gap-3 md:grid-cols-2">
@foreach(collect($resolved)->groupBy('group', true) as $group => $items)
  <section class="rounded-xl border border-slate-800 bg-slate-900 p-4">
    <h2 class="mb-3 font-display font-bold capitalize">{{ $group }}</h2>
    @foreach($items as $key => $s)
      <form method="post" action="{{ route('core.settings.save') }}" class="flex flex-wrap items-center gap-2 border-t border-slate-800 py-2 text-sm first:border-t-0">@csrf
        <input type="hidden" name="scope_type" value="{{ $scopeType }}"><input type="hidden" name="scope_id" value="{{ $scopeId }}">
        <input type="hidden" name="country_id" value="{{ $country?->id }}"><input type="hidden" name="zone_id" value="{{ $zone?->id }}">
        <input type="hidden" name="module_id" value="{{ $module?->id }}"><input type="hidden" name="key" value="{{ $key }}">
        <div class="min-w-40 flex-1"><div class="font-semibold">{{ $s['label'] }}</div>
          <div class="text-xs text-slate-500">from {{ $s['source'] }} @if($s['locked'] || (!$s['editable'] && $s['source'] !== $scopeType)) · 🔒 locked by {{ $s['locked_by'] }} @endif</div></div>
        @php($locked = !$s['editable'] && $s['source'] !== $scopeType)
        <label class="flex items-center gap-1"><input type="checkbox" name="enabled" value="1" @checked($s['enabled']) @disabled($locked)> On</label>
        @if($scopeType !== 'store')<label class="flex items-center gap-1"><input type="checkbox" name="editable" value="1" @checked($s['editable']) @disabled($locked)> Editable below</label>@endif
        @if($s['type'] !== 'toggle')<input name="value[amount]" type="number" step="0.01" value="{{ $s['value']['amount'] ?? '' }}" @disabled($locked) class="w-24 rounded-lg bg-slate-800 px-2 py-1">@endif
        <button class="rounded-lg bg-slate-700 px-3 py-1 disabled:opacity-40" @disabled($locked)>Save</button>
      </form>
    @endforeach
  </section>
@endforeach
</div>
@endsection
