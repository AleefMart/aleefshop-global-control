<?php

namespace App\Models\Core;

use Illuminate\Database\Eloquent\Model;

class BusinessSetting extends Model
{
    protected $table = 'core_business_settings';
    protected $fillable = ['scope_type', 'scope_id', 'module_id', 'key', 'enabled', 'editable', 'value', 'updated_by'];
    protected $casts = ['enabled' => 'boolean', 'editable' => 'boolean', 'value' => 'array'];
}
