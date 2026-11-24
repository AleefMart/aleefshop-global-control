<?php

namespace App\Http\Requests\Core;

use App\Models\Core\Country;
use Illuminate\Foundation\Http\FormRequest;

class StoreTaxRuleRequest extends FormRequest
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
            'zone_id' => ['nullable', 'exists:core_zones,id'],
            'module_id' => ['nullable', 'exists:core_business_modules,id'],
            'category_id' => ['nullable', 'exists:core_store_categories,id'],
            'name' => ['required', 'string', 'max:60'],
            'rate' => ['required', 'numeric', 'between:0,100'],
            'inclusive' => ['boolean'],
            'priority' => ['integer'],
            'is_active' => ['boolean'],
            'starts_on' => ['nullable', 'date'],
            'ends_on' => ['nullable', 'date', 'after_or_equal:starts_on'],
        ];
    }
}
