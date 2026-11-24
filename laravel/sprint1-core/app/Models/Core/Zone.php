<?php

namespace App\Models\Core;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Zone extends Model
{
    protected $table = 'core_zones';
    protected $fillable = ['country_id', 'parent_id', 'type', 'name', 'code', 'center_lat', 'center_lng', 'radius_km', 'polygon', 'is_active'];
    protected $casts = ['polygon' => 'array', 'is_active' => 'boolean', 'center_lat' => 'float', 'center_lng' => 'float', 'radius_km' => 'float'];

    public function country(): BelongsTo { return $this->belongsTo(Country::class); }
    public function parent(): BelongsTo { return $this->belongsTo(self::class, 'parent_id'); }
    public function children(): HasMany { return $this->hasMany(self::class, 'parent_id'); }

    public function scopeSearch(Builder $q, ?string $s): Builder
    {
        return $s ? $q->where('name', 'like', "%$s%") : $q;
    }

    /** Ancestor chain from the top region down to this zone. */
    public function lineage(): array
    {
        $chain = [];
        $z = $this;
        $guard = 0;
        while ($z && $guard++ < 10) {
            array_unshift($chain, $z);
            $z = $z->parent_id ? self::find($z->parent_id) : null;
        }
        return $chain;
    }
}
