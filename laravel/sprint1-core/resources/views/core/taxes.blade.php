@extends('core.layout')
@section('title', 'Tax / VAT rules' . ($country ? ' — '.$country->name : ''))
@section('content')
@include('core.partials.scope')
@if($country)
<form method="post" action="{{ route('core.taxes.store') }}" class="mb-5 grid gap-2 rounded-xl border border-emerald-800 bg-slate-900 p-3 text-sm md:grid-cols-6">@csrf
  <input type="hidden" name="country_id" value="{{ $country->id }}">
  <input name="name" required placeholder="VAT / GST" class="rounded-lg bg-slate-800 px-3 py-2">
  <input name="rate" required type="number" step="0.001" placeholder="Rate %" class="rounded-lg bg-slate-800 px-3 py-2">
  <select name="module_id" class="rounded-lg bg-slate-800 px-3 py-2"><option value="">All modules</option>@foreach($modules as $m)<option value="{{ $m->id }}">{{ $m->name }}</option>@endforeach</select>
  <input name="priority" type="number" value="0" class="rounded-lg bg-slate-800 px-3 py-2">
  <label class="flex items-center gap-2"><input type="checkbox" name="inclusive" value="1"> Inclusive</label>
  <button class="rounded-lg bg-emerald-600 px-4 py-2 font-semibold">Add rule</button>
</form>
@endif
<div class="overflow-x-auto rounded-xl border border-slate-800"><table class="w-full text-sm">
  <thead class="bg-slate-900 text-slate-400"><tr><th class="p-2 text-start">Country</th><th class="p-2 text-start">Name</th><th class="p-2 text-start">Rate</th><th class="p-2 text-start">Applies to</th><th class="p-2 text-start">Inclusive</th></tr></thead>
  <tbody>@foreach($list as $t)<tr class="border-t border-slate-800"><td class="p-2">{{ $t->country->iso2 }}</td><td class="p-2">{{ $t->name }}</td><td class="p-2">{{ $t->rate }}%</td>
  <td class="p-2">{{ $t->module_id ? 'Module #'.$t->module_id : 'All' }}{{ $t->zone_id ? ' · Zone #'.$t->zone_id : '' }}</td><td class="p-2">{{ $t->inclusive ? 'Yes' : 'No' }}</td></tr>@endforeach</tbody></table></div>
<div class="mt-4">{{ $list->links() }}</div>
@endsection
