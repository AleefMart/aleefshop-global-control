<?php

namespace App\Models\Core;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Country extends Model
{
    protected $table = 'core_countries';
    protected $fillable = ['iso2', 'iso3', 'numeric_code', 'name', 'currency_id', 'default_language', 'timezone',
        'phone_code', 'level1_label', 'level2_label', 'status'];

    public function currency(): BelongsTo { return $this->belongsTo(Currency::class); }
    public function languages(): BelongsToMany { return $this->belongsToMany(Language::class, 'core_country_language'); }
    public function modules(): BelongsToMany
    {
        return $this->belongsToMany(BusinessModule::class, 'core_country_module', 'country_id', 'module_id')->withPivot('is_enabled');
    }
    public function zones(): HasMany { return $this->hasMany(Zone::class); }
    public function taxRules(): HasMany { return $this->hasMany(TaxRule::class); }

    public function scopeEnabled(Builder $q): Builder { return $q->whereIn('status', ['live', 'pilot']); }
    public function scopeSearch(Builder $q, ?string $s): Builder
    {
        return $s ? $q->where(fn ($w) => $w->where('name', 'like', "%$s%")->orWhere('iso2', $s)->orWhere('iso3', $s)) : $q;
    }
}
