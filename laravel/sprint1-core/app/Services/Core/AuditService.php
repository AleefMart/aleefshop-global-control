<?php

namespace App\Services\Core;

use App\Models\Core\AuditLog;

class AuditService
{
    public function log(string $action, string $scopeType, int $scopeId, ?array $before, ?array $after, ?int $userId = null): void
    {
        AuditLog::create(['user_id' => $userId ?? auth()->id(), 'action' => $action, 'scope_type' => $scopeType,
            'scope_id' => $scopeId, 'before' => $before, 'after' => $after, 'created_at' => now()]);
    }
}
