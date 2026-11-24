<?php

namespace App\Http\Requests\Core;

use Illuminate\Foundation\Http\FormRequest;

class UpsertSettingRequest extends FormRequest
{
    public function authorize(): bool { return true; } // scope checked in controller via CoreAccessPolicy

    public function rules(): array
    {
        return [
            'scope_type' => ['required', 'in:global,country,zone,store'],
            'scope_id' => ['required_unless:scope_type,global', 'integer', 'min:0'],
            'country_id' => ['required_unless:scope_type,global', 'nullable', 'exists:core_countries,id'],
            'zone_id' => ['nullable', 'exists:core_zones,id'],
            'module_id' => ['nullable', 'exists:core_business_modules,id'],
            'key' => ['required', 'exists:core_setting_definitions,key'],
            'enabled' => ['boolean'],
            'editable' => ['boolean'],
            'value' => ['nullable', 'array'],
        ];
    }
}
