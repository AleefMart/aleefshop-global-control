<?php

namespace App\Models\Core;

use Illuminate\Database\Eloquent\Model;

class Translation extends Model
{
    protected $table = 'core_translations';
    protected $fillable = ['source_hash', 'source_lang', 'target_lang', 'translated'];
}
