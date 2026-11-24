<?php

namespace App\Models\Core;

use Illuminate\Database\Eloquent\Model;

class Policy extends Model
{
    public const TYPES = ['privacy', 'terms', 'return', 'refund', 'shipping', 'seller', 'cookie', 'prohibited_items', 'rewards'];

    protected $table = 'core_policies';
    protected $fillable = ['scope_type', 'scope_id', 'type', 'locale', 'title', 'body', 'version', 'status', 'editable_below', 'published_at', 'updated_by'];
    protected $casts = ['editable_below' => 'boolean', 'published_at' => 'datetime'];
}
