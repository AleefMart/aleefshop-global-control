<?php

namespace App\Models\Core;

use Illuminate\Database\Eloquent\Model;

class SettingDefinition extends Model
{
    protected $table = 'core_setting_definitions';
    protected $fillable = ['key', 'label', 'group', 'type', 'default_value', 'help', 'sort'];
    protected $casts = ['default_value' => 'array'];
}
