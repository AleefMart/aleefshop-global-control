<?php

namespace App\Http\Resources\Core;

use Illuminate\Http\Resources\Json\JsonResource;

class ZoneResource extends JsonResource
{
    public function toArray($request): array
    {
        return ['id' => $this->id, 'country_id' => $this->country_id, 'parent_id' => $this->parent_id, 'type' => $this->type,
            'name' => $this->name, 'code' => $this->code, 'center' => $this->center_lat !== null ? ['lat' => $this->center_lat, 'lng' => $this->center_lng] : null,
            'radius_km' => $this->radius_km, 'polygon' => $this->polygon, 'is_active' => $this->is_active];
    }
}
