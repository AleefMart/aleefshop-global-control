@extends('core.layout')
@section('title', 'Policies' . ($country ? ' — '.$country->name : ' — Global'))
@section('content')
@include('core.partials.scope')
<details class="mb-5 rounded-xl border border-emerald-800 bg-slate-900">
  <summary class="cursor-pointer p-3 font-semibold text-emerald-300">+ New policy version ({{ $country ? $country->name : 'Global' }})</summary>
  <form method="post" action="{{ route('core.policies.save') }}" class="grid gap-3 border-t border-slate-800 p-3 text-sm md:grid-cols-3">@csrf
    <input type="hidden" name="scope_type" value="{{ $country ? 'country' : 'global' }}"><input type="hidden" name="scope_id" value="{{ $country?->id ?? 0 }}"><input type="hidden" name="country_id" value="{{ $country?->id }}">
    <select name="type" class="rounded-lg bg-slate-800 px-3 py-2">@foreach($types as $t)<option value="{{ $t }}">{{ str_replace('_', ' ', ucfirst($t)) }}</option>@endforeach</select>
    <input name="locale" value="{{ $country?->default_language ?? 'en' }}" class="rounded-lg bg-slate-800 px-3 py-2">
    <input name="title" required placeholder="Title" class="rounded-lg bg-slate-800 px-3 py-2">
    <textarea name="body" required rows="6" placeholder="Policy text" class="rounded-lg bg-slate-800 px-3 py-2 md:col-span-3"></textarea>
    <label class="flex items-center gap-2"><input type="checkbox" name="editable_below" value="1" checked> Lower levels may write their own</label>
    <label class="flex items-center gap-2"><input type="checkbox" name="publish" value="1"> Publish now</label>
    <button class="rounded-lg bg-emerald-600 px-4 py-2 font-semibold">Save</button>
  </form>
</details>
<div class="space-y-2">@foreach($list as $p)
  <details class="rounded-xl border border-slate-800 bg-slate-900 text-sm"><summary class="flex cursor-pointer flex-wrap gap-3 p-3">
    <span class="font-semibold">{{ $p->title }}</span><span class="text-slate-400">{{ $p->type }} · {{ $p->scope_type }} · {{ $p->locale }} · v{{ $p->version }}</span>
    <span class="ms-auto rounded-full px-2 text-xs {{ $p->status === 'published' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-700' }}">{{ $p->status }}</span></summary>
    <div class="whitespace-pre-line border-t border-slate-800 p-3 text-slate-300">{{ $p->body }}</div></details>
@endforeach</div>
<div class="mt-4">{{ $list->links() }}</div>
@endsection
