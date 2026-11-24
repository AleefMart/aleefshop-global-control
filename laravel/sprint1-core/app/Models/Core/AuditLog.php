<?php

namespace App\Models\Core;

use Illuminate\Database\Eloquent\Model;

class AuditLog extends Model
{
    public $timestamps = false;
    protected $table = 'core_audit_logs';
    protected $fillable = ['user_id', 'action', 'scope_type', 'scope_id', 'before', 'after', 'created_at'];
    protected $casts = ['before' => 'array', 'after' => 'array', 'created_at' => 'datetime'];
}
