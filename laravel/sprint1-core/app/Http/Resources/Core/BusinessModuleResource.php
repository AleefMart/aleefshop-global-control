<?php

namespace App\Http\Resources\Core;

use Illuminate\Http\Resources\Json\JsonResource;

class BusinessModuleResource extends JsonResource
{
    public function toArray($request): array
    {
        return ['id' => $this->id, 'slug' => $this->slug, 'name' => $this->name, 'icon' => $this->icon,
            'description' => $this->description, 'features' => $this->features ?? [], 'is_default' => $this->is_default,
            'is_active' => $this->is_active,
            'categories' => StoreCategoryResource::collection($this->whenLoaded('categories'))];
    }
}
