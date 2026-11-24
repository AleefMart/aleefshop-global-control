<?php

namespace App\Http\Requests\Core;

use App\Models\Core\Country;
use Illuminate\Foundation\Http\FormRequest;

class StoreZoneRequest extends FormRequest
{
    public function authorize(): bool
    {
        $c = Country::find($this->input('country_id'));
        return $c && ($this->user()?->can('manageCountry', $c) ?? false);
    }

    public function rules(): array
    {
        return [
            'country_id' => ['required', 'exists:core_countries,id'],
            'parent_id' => ['nullable', 'exists:core_zones,id'],
            'type' => ['required', 'in:region,city,area,business'],
            'name' => ['required', 'string', 'max:120'],
            'code' => ['nullable', 'string', 'max:40'],
            'center_lat' => ['nullable', 'numeric', 'between:-90,90', 'required_with:radius_km'],
            'center_lng' => ['nullable', 'numeric', 'between:-180,180', 'required_with:radius_km'],
            'radius_km' => ['nullable', 'numeric', 'min:0.1', 'max:500'],
            'polygon' => ['nullable', 'array', 'min:3'],
            'polygon.*' => ['array', 'size:2'],
            'is_active' => ['boolean'],
        ];
    }
}
