<?php

namespace App\Models\Core;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class StoreCategory extends Model
{
    protected $table = 'core_store_categories';
    protected $fillable = ['module_id', 'parent_id', 'slug', 'name', 'default_commission', 'is_active'];
    protected $casts = ['default_commission' => 'decimal:2', 'is_active' => 'boolean'];

    public function module(): BelongsTo { return $this->belongsTo(BusinessModule::class, 'module_id'); }
    public function parent(): BelongsTo { return $this->belongsTo(self::class, 'parent_id'); }
    public function children(): HasMany { return $this->hasMany(self::class, 'parent_id'); }
}
