@extends('core.layout')
@section('title', 'Business modules')
@section('content')
<details class="mb-5 rounded-xl border border-emerald-800 bg-slate-900" @if($errors->any()) open @endif>
  <summary class="cursor-pointer p-3 font-semibold text-emerald-300">+ New business module</summary>
  <form method="post" action="{{ route('core.modules.store') }}" class="grid gap-3 border-t border-slate-800 p-3 text-sm md:grid-cols-2">
    @csrf
    <input name="name" required placeholder="Name, e.g. Pet Care ERP" class="rounded-lg bg-slate-800 px-3 py-2">
    <input name="icon" placeholder="Icon (lucide name)" class="rounded-lg bg-slate-800 px-3 py-2">
    <input name="categories_csv" placeholder="Store categories, comma separated" class="rounded-lg bg-slate-800 px-3 py-2 md:col-span-2">
    <select name="copy_from_id" class="rounded-lg bg-slate-800 px-3 py-2"><option value="">Copy features from… (optional)</option>@foreach($all as $m)<option value="{{ $m->id }}">{{ $m->name }}</option>@endforeach</select>
    <select name="country_ids[]" multiple class="h-24 rounded-lg bg-slate-800 px-3 py-2">@foreach($countries as $c)<option value="{{ $c->id }}">{{ $c->name }}</option>@endforeach</select>
    <textarea name="description" placeholder="Description" class="rounded-lg bg-slate-800 px-3 py-2 md:col-span-2"></textarea>
    <button class="rounded-lg bg-emerald-600 px-4 py-2 font-semibold md:w-48">Create module</button>
  </form>
</details>
<form method="get" class="mb-4"><input name="search" value="{{ request('search') }}" placeholder="Search modules" class="rounded-lg bg-slate-800 px-3 py-2 text-sm"></form>
<div class="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
@foreach($list as $m)
  <div class="rounded-xl border border-slate-800 bg-slate-900 p-4 text-sm">
    <div class="flex items-center justify-between"><h3 class="font-display font-bold">{{ $m->name }}</h3>@if($m->is_default)<span class="text-xs text-slate-500">default</span>@endif</div>
    <div class="mt-2 flex flex-wrap gap-1">@foreach($m->categories as $cat)<span class="rounded-full bg-amber-500/15 px-2 py-0.5 text-xs text-amber-200">{{ $cat->name }}</span>@endforeach</div>
    <div class="mt-2 text-xs text-slate-400">{{ count($m->features ?? []) }} features</div>
    <form method="post" action="{{ route('core.modules.categories.store', $m) }}" class="mt-3 flex gap-2">@csrf
      <input name="name" required placeholder="New store category" class="flex-1 rounded-lg bg-slate-800 px-2 py-1">
      <input name="default_commission" type="number" step="0.01" placeholder="%" class="w-16 rounded-lg bg-slate-800 px-2 py-1">
      <button class="rounded-lg bg-slate-700 px-3">Add</button></form>
  </div>
@endforeach
</div>
<div class="mt-4">{{ $list->links() }}</div>
@endsection
