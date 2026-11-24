<?php

namespace App\Http\Resources\Core;

use Illuminate\Http\Resources\Json\JsonResource;

class CountryResource extends JsonResource
{
    public function toArray($request): array
    {
        return [
            'id' => $this->id, 'iso2' => $this->iso2, 'iso3' => $this->iso3, 'name' => $this->name,
            'status' => $this->status, 'timezone' => $this->timezone, 'phone_code' => $this->phone_code,
            'default_language' => $this->default_language,
            'labels' => ['level1' => $this->level1_label, 'level2' => $this->level2_label],
            'currency' => new CurrencyResource($this->whenLoaded('currency')),
            'languages' => $this->whenLoaded('languages', fn () => $this->languages->pluck('code')),
            'modules' => $this->whenLoaded('modules', fn () => $this->modules->where('pivot.is_enabled', true)->pluck('slug')->values()),
        ];
    }
}
