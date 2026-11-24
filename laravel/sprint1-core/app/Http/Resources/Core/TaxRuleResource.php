<?php

namespace App\Http\Resources\Core;

use Illuminate\Http\Resources\Json\JsonResource;

class TaxRuleResource extends JsonResource
{
    public function toArray($request): array
    {
        return ['id' => $this->id, 'country_id' => $this->country_id, 'zone_id' => $this->zone_id, 'module_id' => $this->module_id,
            'category_id' => $this->category_id, 'name' => $this->name, 'rate' => $this->rate, 'inclusive' => $this->inclusive,
            'priority' => $this->priority, 'is_active' => $this->is_active,
            'starts_on' => $this->starts_on?->toDateString(), 'ends_on' => $this->ends_on?->toDateString()];
    }
}
