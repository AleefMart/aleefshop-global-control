<?php

namespace App\Http\Requests\Core;

use Illuminate\Foundation\Http\FormRequest;

class StoreBusinessModuleRequest extends FormRequest
{
    public function authorize(): bool { return $this->user()?->can('manageGlobal', \App\Models\Core\BusinessModule::class) ?? false; }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:80'],
            'slug' => ['nullable', 'alpha_dash', 'max:60', 'unique:core_business_modules,slug'],
            'icon' => ['nullable', 'string', 'max:40'],
            'description' => ['nullable', 'string', 'max:1000'],
            'features' => ['array'], 'features.*' => ['string', 'max:60'],
            'categories' => ['array'], 'categories.*' => ['string', 'max:80'],
            'copy_from_id' => ['nullable', 'exists:core_business_modules,id'],
            'country_ids' => ['array'], 'country_ids.*' => ['exists:core_countries,id'],
        ];
    }
}
