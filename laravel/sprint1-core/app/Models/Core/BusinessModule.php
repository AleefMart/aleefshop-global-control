<?php

namespace App\Models\Core;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class BusinessModule extends Model
{
    protected $table = 'core_business_modules';
    protected $fillable = ['slug', 'name', 'icon', 'description', 'features', 'is_default', 'is_active', 'sort'];
    protected $casts = ['features' => 'array', 'is_default' => 'boolean', 'is_active' => 'boolean'];

    public function categories(): HasMany { return $this->hasMany(StoreCategory::class, 'module_id'); }
    public function countries(): BelongsToMany
    {
        return $this->belongsToMany(Country::class, 'core_country_module', 'module_id', 'country_id')->withPivot('is_enabled');
    }
    public function scopeSearch(Builder $q, ?string $s): Builder
    {
        return $s ? $q->where(fn ($w) => $w->where('name', 'like', "%$s%")->orWhere('slug', 'like', "%$s%")) : $q;
    }
}
