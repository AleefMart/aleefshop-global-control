<?php

namespace App\Models\Core;

use Illuminate\Database\Eloquent\Model;

class Currency extends Model
{
    protected $table = 'core_currencies';
    protected $fillable = ['code', 'numeric_code', 'name', 'symbol', 'decimals', 'rate_to_bdt', 'is_active', 'rate_updated_at'];
    protected $casts = ['rate_to_bdt' => 'decimal:8', 'is_active' => 'boolean', 'rate_updated_at' => 'datetime'];
}
