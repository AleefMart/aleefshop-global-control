<?php

namespace App\Policies\Core;

use App\Models\Core\Country;
use Illuminate\Support\Facades\DB;

/**
 * Who may change what:
 * - master: everything (Global, every country, zone, store)
 * - country_admin: only countries assigned in core_admin_countries, and zones/stores inside them
 * - store_admin: only their own store (users.core_store_id)
 */
class CoreAccessPolicy
{
    public function manageGlobal($user): bool { return $user->core_role === 'master'; }

    public function manageCountry($user, Country|int $country): bool
    {
        if ($user->core_role === 'master') return true;
        $id = $country instanceof Country ? $country->id : $country;
        return $user->core_role === 'country_admin'
            && DB::table('core_admin_countries')->where(['user_id' => $user->id, 'country_id' => $id])->exists();
    }

    public function manageStore($user, int $storeId, ?int $countryId = null): bool
    {
        if ($user->core_role === 'store_admin') return (int) $user->core_store_id === $storeId;
        return $countryId ? $this->manageCountry($user, $countryId) : $this->manageGlobal($user);
    }

    /** Scope check used by settings and policies. */
    public function manageScope($user, string $scopeType, int $scopeId, ?int $countryId): bool
    {
        return match ($scopeType) {
            'global' => $this->manageGlobal($user),
            'country' => $this->manageCountry($user, $scopeId),
            'zone' => $countryId && $this->manageCountry($user, $countryId),
            'store' => $this->manageStore($user, $scopeId, $countryId),
            default => false,
        };
    }
}
