<?php

namespace App\Http\Controllers\Admin\Core;

use App\Http\Controllers\Controller;
use App\Http\Requests\Core\StoreBusinessModuleRequest;
use App\Http\Requests\Core\StorePolicyRequest;
use App\Http\Requests\Core\StoreStoreCategoryRequest;
use App\Http\Requests\Core\StoreTaxRuleRequest;
use App\Http\Requests\Core\StoreZoneRequest;
use App\Http\Requests\Core\UpsertSettingRequest;
use App\Models\Core\AuditLog;
use App\Models\Core\BusinessModule;
use App\Models\Core\Country;
use App\Models\Core\Currency;
use App\Models\Core\Policy;
use App\Models\Core\TaxRule;
use App\Models\Core\Zone;
use App\Services\Core\ModuleService;
use App\Services\Core\PolicyService;
use App\Services\Core\SettingResolver;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

/** Blade admin for the Common Core engine. Same services as the REST API — no duplicated rules. */
class CoreAdminController extends Controller
{
    private function scope(Request $r): array
    {
        $country = $r->filled('country') ? Country::with('currency')->where('iso2', strtoupper($r->country))->first() : null;
        if ($country && ! Gate::allows('manageCountry', $country)) abort(403, 'This country is not assigned to you');
        return ['country' => $country, 'zone' => $r->filled('zone') ? Zone::find($r->zone) : null,
            'module' => $r->filled('module') ? BusinessModule::where('slug', $r->module)->first() : null,
            'store' => $r->integer('store') ?: null];
    }

    public function dashboard(Request $r)
    {
        $s = $this->scope($r);
        return view('core.dashboard', $s + [
            'stats' => ['countries_live' => Country::enabled()->count(), 'countries_total' => Country::count(),
                'currencies' => Currency::where('is_active', true)->count(), 'modules' => BusinessModule::where('is_active', true)->count(),
                'zones' => Zone::when($s['country'], fn ($q, $c) => $q->where('country_id', $c->id))->count(),
                'policies' => Policy::where('status', 'published')->count()],
            'audit' => AuditLog::latest('created_at')->limit(12)->get(),
        ]);
    }

    public function countries(Request $r)
    {
        $list = Country::with('currency')->search($r->search)->when($r->status, fn ($q, $v) => $q->where('status', $v))
            ->orderByRaw("status = 'disabled'")->orderBy('name')->paginate(25)->withQueryString();
        return view('core.countries', ['list' => $list, 'currencies' => Currency::orderBy('code')->get(['id', 'code']), 'modules' => BusinessModule::orderBy('sort')->get()]);
    }

    public function updateCountry(Request $r, Country $country)
    {
        Gate::authorize('manageGlobal', Country::class);
        $d = $r->validate(['status' => ['required', 'in:disabled,pilot,live,paused'], 'currency_id' => ['nullable', 'exists:core_currencies,id'],
            'module_ids' => ['array'], 'module_ids.*' => ['exists:core_business_modules,id']]);
        $country->update(array_filter($d, fn ($k) => $k !== 'module_ids', ARRAY_FILTER_USE_KEY));
        if ($r->has('module_ids')) $country->modules()->sync(collect($d['module_ids'] ?? [])->mapWithKeys(fn ($id) => [$id => ['is_enabled' => true]])->all());
        if ($country->currency && $d['status'] !== 'disabled') $country->currency->update(['is_active' => true]);
        return back()->with('ok', "{$country->name} saved");
    }

    public function modules(Request $r)
    {
        return view('core.modules', ['list' => BusinessModule::with('categories')->search($r->search)->orderBy('sort')->paginate(30)->withQueryString(),
            'all' => BusinessModule::orderBy('name')->get(['id', 'name']), 'countries' => Country::enabled()->orderBy('name')->get(['id', 'name', 'iso2'])]);
    }

    public function storeModule(StoreBusinessModuleRequest $r, ModuleService $m)
    {
        $data = $r->validated();
        $data['categories'] = array_values(array_filter(array_map('trim', explode(',', (string) $r->input('categories_csv')))));
        $m->create($data, $r->user()->id);
        return back()->with('ok', 'Business module created');
    }

    public function storeCategory(StoreStoreCategoryRequest $r, BusinessModule $module, ModuleService $m)
    {
        $m->addCategory($module, $r->validated());
        return back()->with('ok', 'Store category created');
    }

    public function zones(Request $r)
    {
        $s = $this->scope($r);
        $list = Zone::with('parent')->search($r->search)->when($s['country'], fn ($q, $c) => $q->where('country_id', $c->id))
            ->when($r->type, fn ($q, $v) => $q->where('type', $v))->orderBy('type')->orderBy('name')->paginate(30)->withQueryString();
        return view('core.zones', $s + ['list' => $list, 'countries' => Country::enabled()->orderBy('name')->get(),
            'parents' => $s['country'] ? Zone::where('country_id', $s['country']->id)->where('type', '!=', 'business')->orderBy('name')->get() : collect()]);
    }

    public function storeZone(StoreZoneRequest $r)
    {
        Zone::create($r->validated());
        return back()->with('ok', 'Zone created');
    }

    public function settings(Request $r, SettingResolver $res)
    {
        $s = $this->scope($r);
        return view('core.settings', $s + [
            'resolved' => $res->resolveAll($s['country']?->id, $s['zone']?->id, $s['store'], $s['module']?->id),
            'countries' => Country::enabled()->orderBy('name')->get(), 'modules' => BusinessModule::orderBy('sort')->get(),
            'zones' => $s['country'] ? Zone::where('country_id', $s['country']->id)->orderBy('name')->get() : collect(),
            'scopeType' => $s['store'] ? 'store' : ($s['zone'] ? 'zone' : ($s['country'] ? 'country' : 'global')),
        ]);
    }

    public function saveSetting(UpsertSettingRequest $r, SettingResolver $res)
    {
        $d = $r->validated();
        $scopeId = $d['scope_type'] === 'global' ? 0 : (int) $d['scope_id'];
        Gate::authorize('manageScope', [$d['scope_type'], $scopeId, $d['country_id'] ?? null]);
        try {
            $res->write($d['scope_type'], $scopeId, $d['key'], $d + ['enabled' => $r->boolean('enabled'), 'editable' => $r->boolean('editable')],
                $d['module_id'] ?? null, $r->user()->id, $d['country_id'] ?? null, $d['zone_id'] ?? null);
        } catch (\DomainException $e) {
            return back()->withErrors(['key' => $e->getMessage()]);
        }
        return back()->with('ok', 'Setting saved');
    }

    public function policies(Request $r)
    {
        $s = $this->scope($r);
        $list = Policy::when($r->type, fn ($q, $v) => $q->where('type', $v))
            ->when($s['country'], fn ($q, $c) => $q->where(fn ($w) => $w->where('scope_type', 'global')->orWhere(fn ($x) => $x->where('scope_type', 'country')->where('scope_id', $c->id))))
            ->latest('updated_at')->paginate(25)->withQueryString();
        return view('core.policies', $s + ['list' => $list, 'types' => Policy::TYPES, 'countries' => Country::enabled()->orderBy('name')->get()]);
    }

    public function savePolicy(StorePolicyRequest $r, PolicyService $ps)
    {
        $d = $r->validated();
        $scopeId = $d['scope_type'] === 'global' ? 0 : (int) $d['scope_id'];
        Gate::authorize('manageScope', [$d['scope_type'], $scopeId, $d['country_id'] ?? null]);
        $p = Policy::create(['scope_type' => $d['scope_type'], 'scope_id' => $scopeId, 'type' => $d['type'], 'locale' => $d['locale'], 'title' => $d['title'],
            'body' => $d['body'], 'editable_below' => $r->boolean('editable_below', true), 'status' => 'draft', 'version' => 0, 'updated_by' => $r->user()->id]);
        if ($r->boolean('publish')) $ps->publish($p, $r->user()->id);
        return back()->with('ok', $r->boolean('publish') ? 'Policy published' : 'Draft saved');
    }

    public function taxes(Request $r)
    {
        $s = $this->scope($r);
        return view('core.taxes', $s + ['list' => TaxRule::with('country')->when($s['country'], fn ($q, $c) => $q->where('country_id', $c->id))
            ->orderBy('country_id')->orderByDesc('priority')->paginate(30)->withQueryString(),
            'countries' => Country::enabled()->orderBy('name')->get(), 'modules' => BusinessModule::orderBy('sort')->get()]);
    }

    public function storeTax(StoreTaxRuleRequest $r)
    {
        TaxRule::create($r->validated() + ['inclusive' => $r->boolean('inclusive'), 'is_active' => true]);
        return back()->with('ok', 'Tax rule created');
    }
}
