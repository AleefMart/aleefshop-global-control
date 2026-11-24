<?php

namespace App\Http\Resources\Core;

use Illuminate\Http\Resources\Json\JsonResource;

class PolicyResource extends JsonResource
{
    public function toArray($request): array
    {
        return ['id' => $this->id, 'scope' => ['type' => $this->scope_type, 'id' => $this->scope_id], 'type' => $this->type,
            'locale' => $this->locale, 'title' => $this->title, 'body' => $this->body, 'version' => $this->version,
            'status' => $this->status, 'editable_below' => $this->editable_below, 'published_at' => $this->published_at?->toIso8601String()];
    }
}
