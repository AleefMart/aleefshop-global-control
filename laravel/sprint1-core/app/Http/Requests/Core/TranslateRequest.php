<?php

namespace App\Http\Requests\Core;

use Illuminate\Foundation\Http\FormRequest;

class TranslateRequest extends FormRequest
{
    public function authorize(): bool { return true; }

    public function rules(): array
    {
        return [
            'q' => ['required', 'array', 'max:50'],
            'q.*' => ['string', 'max:5000'],
            'target' => ['required', 'string', 'max:8'],
            'source' => ['nullable', 'string', 'max:8'],
        ];
    }
}
