<?php

namespace App\Http\Resources\Core;

use Illuminate\Http\Resources\Json\JsonResource;

class StoreCategoryResource extends JsonResource
{
    public function toArray($request): array
    {
        return ['id' => $this->id, 'module_id' => $this->module_id, 'parent_id' => $this->parent_id, 'slug' => $this->slug,
            'name' => $this->name, 'default_commission' => $this->default_commission !== null ? (float) $this->default_commission : null,
            'is_active' => $this->is_active];
    }
}
