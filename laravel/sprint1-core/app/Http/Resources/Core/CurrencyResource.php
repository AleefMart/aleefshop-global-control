<?php

namespace App\Http\Resources\Core;

use Illuminate\Http\Resources\Json\JsonResource;

class CurrencyResource extends JsonResource
{
    public function toArray($request): array
    {
        return ['code' => $this->code, 'name' => $this->name, 'symbol' => $this->symbol, 'decimals' => $this->decimals,
            'rate_to_bdt' => (float) $this->rate_to_bdt, 'is_active' => $this->is_active, 'points_per_unit' => 100];
    }
}
