<?php

namespace App\Models\Core;

use Illuminate\Database\Eloquent\Model;

class Language extends Model
{
    protected $table = 'core_languages';
    protected $fillable = ['code', 'name', 'native_name', 'rtl', 'is_active'];
    protected $casts = ['rtl' => 'boolean', 'is_active' => 'boolean'];
}
