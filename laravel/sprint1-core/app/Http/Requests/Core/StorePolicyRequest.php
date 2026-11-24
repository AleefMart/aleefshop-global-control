<?php

namespace App\Http\Requests\Core;

use App\Models\Core\Policy;
use Illuminate\Foundation\Http\FormRequest;

class StorePolicyRequest extends FormRequest
{
    public function authorize(): bool { return true; }

    public function rules(): array
    {
        return [
            'scope_type' => ['required', 'in:global,country,zone,store'],
            'scope_id' => ['required_unless:scope_type,global', 'integer', 'min:0'],
            'country_id' => ['required_unless:scope_type,global', 'nullable', 'exists:core_countries,id'],
            'type' => ['required', 'in:'.implode(',', Policy::TYPES)],
            'locale' => ['required', 'string', 'max:8'],
            'title' => ['required', 'string', 'max:160'],
            'body' => ['required', 'string', 'max:100000'],
            'editable_below' => ['boolean'],
            'publish' => ['boolean'],
        ];
    }
}
