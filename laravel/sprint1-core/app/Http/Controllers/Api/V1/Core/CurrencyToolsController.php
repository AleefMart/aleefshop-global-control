<?php

namespace App\Http\Controllers\Api\V1\Core;

use App\Http\Controllers\Controller;
use App\Services\Core\CurrencyService;
use App\Support\ApiResponse;
use Illuminate\Http\Request;

class CurrencyToolsController extends Controller
{
    use ApiResponse;

    /** GET /api/v1/core/convert?amount=&from=&to= */
    public function convert(Request $r, CurrencyService $fx)
    {
        $d = $r->validate(['amount' => ['required', 'numeric'], 'from' => ['required', 'size:3'], 'to' => ['required', 'size:3']]);
        try {
            $out = $fx->convert((float) $d['amount'], $d['from'], $d['to']);
        } catch (\InvalidArgumentException $e) {
            return $this->fail($e->getMessage());
        }
        return $this->ok(['amount' => (float) $d['amount'], 'from' => strtoupper($d['from']), 'to' => strtoupper($d['to']), 'result' => $out,
            'via' => CurrencyService::BASE, 'points' => $fx->amountToPoints($out)]);
    }

    /** GET /api/v1/core/points/convert?points=&from=&to= */
    public function points(Request $r, CurrencyService $fx)
    {
        $d = $r->validate(['points' => ['required', 'integer', 'min:0'], 'from' => ['required', 'size:3'], 'to' => ['required', 'size:3']]);
        return $this->ok(['points' => (int) $d['points'], 'from' => strtoupper($d['from']), 'to' => strtoupper($d['to']),
            'result' => $fx->convertPoints((int) $d['points'], $d['from'], $d['to']), 'points_per_unit' => CurrencyService::POINTS_PER_UNIT]);
    }
}
