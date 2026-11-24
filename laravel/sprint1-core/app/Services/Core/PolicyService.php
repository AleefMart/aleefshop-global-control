<?php

namespace App\Services\Core;

use App\Events\Core\PolicyPublished;
use App\Models\Core\Policy;
use Illuminate\Support\Facades\DB;

/**
 * Policies (privacy, terms, return, shipping...) exist per scope and locale.
 * Effective text = most local published version, unless a higher scope set editable_below=false.
 * Publishing creates a new version; old published versions are archived, never edited.
 */
class PolicyService
{
    /** @param array<int,array{0:string,1:int}> $chain [['global',0],['country',5],['store',9]] */
    public function effective(string $type, array $chain, string $locale = 'en'): ?Policy
    {
        $found = null;
        foreach ($chain as [$scope, $id]) {
            $p = Policy::where(compact('type'))->where('scope_type', $scope)->where('scope_id', $id)
                ->where('status', 'published')->whereIn('locale', array_unique([$locale, 'en']))
                ->orderByRaw('locale = ? desc', [$locale])->orderByDesc('version')->first();
            if ($p) {
                $found = $p;
                if (! $p->editable_below) break;
            }
        }
        return $found;
    }

    public function publish(Policy $draft, ?int $userId = null): Policy
    {
        return DB::transaction(function () use ($draft, $userId) {
            $q = Policy::where(['type' => $draft->type, 'scope_type' => $draft->scope_type, 'scope_id' => $draft->scope_id, 'locale' => $draft->locale]);
            $next = ((int) (clone $q)->max('version')) + 1;
            (clone $q)->where('status', 'published')->update(['status' => 'archived']);
            $draft->fill(['status' => 'published', 'version' => $next, 'published_at' => now(), 'updated_by' => $userId])->save();
            app(AuditService::class)->log("policy.{$draft->type}.publish", $draft->scope_type, $draft->scope_id, null, ['version' => $next], $userId);
            event(new PolicyPublished($draft));
            return $draft;
        });
    }
}
