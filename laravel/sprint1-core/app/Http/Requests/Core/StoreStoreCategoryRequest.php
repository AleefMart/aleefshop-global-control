<?php

namespace App\Http\Requests\Core;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreStoreCategoryRequest extends FormRequest
{
    public function authorize(): bool { return $this->user()?->can('manageGlobal', \App\Models\Core\BusinessModule::class) ?? false; }

    public function rules(): array
    {
        $module = $this->route('module');
        return [
            'name' => ['required', 'string', 'max:80'],
            'slug' => ['nullable', 'alpha_dash', Rule::unique('core_store_categories')->where('module_id', is_object($module) ? $module->id : $module)],
            'parent_id' => ['nullable', 'exists:core_store_categories,id'],
            'default_commission' => ['nullable', 'numeric', 'between:0,100'],
        ];
    }
}
