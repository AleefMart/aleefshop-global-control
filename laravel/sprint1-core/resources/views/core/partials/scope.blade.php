{{-- Scope filter bar: Global / Country / Zone / Module / Store. Everything below follows it. --}}
<form method="get" class="mb-5 flex flex-wrap items-end gap-2 rounded-xl border border-slate-800 bg-slate-900 p-3 text-sm">
  <input name="search" value="{{ request('search') }}" placeholder="Search…" class="rounded-lg bg-slate-800 px-3 py-2">
  @isset($countries)
  <select name="country" class="rounded-lg bg-slate-800 px-3 py-2" onchange="this.form.submit()">
    <option value="">🌐 Global</option>
    @foreach($countries as $c)<option value="{{ $c->iso2 }}" @selected(request('country') === $c->iso2)>{{ $c->name }}</option>@endforeach
  </select>
  @endisset
  @isset($zones)
  <select name="zone" class="rounded-lg bg-slate-800 px-3 py-2"><option value="">All zones</option>
    @foreach($zones as $z)<option value="{{ $z->id }}" @selected(request('zone') == $z->id)>{{ ucfirst($z->type) }} · {{ $z->name }}</option>@endforeach
  </select>
  @endisset
  @isset($modules)
  <select name="module" class="rounded-lg bg-slate-800 px-3 py-2"><option value="">All modules</option>
    @foreach($modules as $m)<option value="{{ $m->slug }}" @selected(request('module') === $m->slug)>{{ $m->name }}</option>@endforeach
  </select>
  @endisset
  @if($withStore ?? false)<input name="store" type="number" value="{{ request('store') }}" placeholder="Store ID" class="w-28 rounded-lg bg-slate-800 px-3 py-2">@endif
  <button class="rounded-lg bg-emerald-600 px-4 py-2 font-semibold">Apply</button>
</form>
