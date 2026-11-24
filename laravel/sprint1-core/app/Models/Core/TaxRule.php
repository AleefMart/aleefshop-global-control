<?php

namespace App\Models\Core;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TaxRule extends Model
{
    protected $table = 'core_tax_rules';
    protected $fillable = ['country_id', 'zone_id', 'module_id', 'category_id', 'name', 'rate', 'inclusive', 'priority', 'is_active', 'starts_on', 'ends_on'];
    protected $casts = ['rate' => 'float', 'inclusive' => 'boolean', 'is_active' => 'boolean', 'starts_on' => 'date', 'ends_on' => 'date'];

    public function country(): BelongsTo { return $this->belongsTo(Country::class); }
}
