@extends('core.layout')
@section('title', 'Countries & currency')
@section('content')
<form method="get" class="mb-4 flex flex-wrap gap-2 text-sm">
  <input name="search" value="{{ request('search') }}" placeholder="Name or ISO code" class="rounded-lg bg-slate-800 px-3 py-2">
  <select name="status" class="rounded-lg bg-slate-800 px-3 py-2"><option value="">Any status</option>
    @foreach(['live','pilot','paused','disabled'] as $s)<option @selected(request('status') === $s)>{{ $s }}</option>@endforeach</select>
  <button class="rounded-lg bg-emerald-600 px-4 py-2">Filter</button>
</form>
<div class="space-y-2">
@foreach($list as $c)
  <details class="rounded-xl border border-slate-800 bg-slate-900">
    <summary class="flex cursor-pointer flex-wrap items-center gap-3 p-3 text-sm">
      <span class="w-10 font-mono text-amber-400">{{ $c->iso2 }}</span><span class="flex-1 font-semibold">{{ $c->name }}</span>
      <span class="text-slate-400">{{ $c->currency?->code ?? '—' }}</span>
      <span class="rounded-full px-2 py-0.5 text-xs {{ $c->status === 'live' ? 'bg-emerald-500/20 text-emerald-300' : ($c->status === 'disabled' ? 'bg-slate-700' : 'bg-amber-500/20 text-amber-300') }}">{{ $c->status }}</span>
    </summary>
    <form method="post" action="{{ route('core.countries.update', $c) }}" class="grid gap-3 border-t border-slate-800 p-3 text-sm md:grid-cols-3">
      @csrf
      <label>Status<select name="status" class="mt-1 w-full rounded-lg bg-slate-800 px-3 py-2">@foreach(['disabled','pilot','live','paused'] as $s)<option @selected($c->status === $s)>{{ $s }}</option>@endforeach</select></label>
      <label>Currency<select name="currency_id" class="mt-1 w-full rounded-lg bg-slate-800 px-3 py-2">@foreach($currencies as $cu)<option value="{{ $cu->id }}" @selected($c->currency_id === $cu->id)>{{ $cu->code }}</option>@endforeach</select></label>
      <fieldset class="md:col-span-3"><legend class="mb-1">Business modules enabled here</legend>
        <input type="hidden" name="module_ids" value="">
        <div class="flex flex-wrap gap-2">@foreach($modules as $m)
          <label class="flex items-center gap-1 rounded-lg bg-slate-800 px-2 py-1"><input type="checkbox" name="module_ids[]" value="{{ $m->id }}" @checked($c->modules->contains($m->id))> {{ $m->name }}</label>
        @endforeach</div></fieldset>
      <button class="rounded-lg bg-emerald-600 px-4 py-2 font-semibold md:col-span-3 md:w-40">Save</button>
    </form>
  </details>
@endforeach
</div>
<div class="mt-4">{{ $list->links() }}</div>
@endsection
