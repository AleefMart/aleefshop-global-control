<?php

namespace App\Http\Controllers\Api\V1\Core;

use App\Http\Controllers\Controller;
use App\Http\Requests\Core\TranslateRequest;
use App\Models\Core\Language;
use App\Services\Core\TranslationService;
use App\Support\ApiResponse;
use Illuminate\Http\Request;

class TranslationController extends Controller
{
    use ApiResponse;

    public function __construct(private TranslationService $tr) {}

    public function languages() { return $this->ok(Language::where('is_active', true)->orderBy('name')->get(['code', 'name', 'native_name', 'rtl'])); }

    public function detect(Request $r)
    {
        $d = $r->validate(['q' => ['required', 'string', 'max:5000']]);
        try { return $this->ok($this->tr->detect($d['q'])); }
        catch (\Throwable $e) { report($e); return $this->fail('Language detection unavailable', 503); }
    }

    public function translate(TranslateRequest $r)
    {
        $d = $r->validated();
        try { return $this->ok(['target' => $d['target'], 'translations' => $this->tr->translate($d['q'], $d['target'], $d['source'] ?? null)]); }
        catch (\Throwable $e) { report($e); return $this->fail('Translation unavailable', 503); }
    }
}
