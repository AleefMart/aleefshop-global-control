<?php

namespace App\Services\Core;

use App\Models\Core\Currency;
use InvalidArgumentException;

/**
 * Single source of truth for money and points.
 * - Platform base currency is BDT; every conversion goes through BDT.
 * - 1 unit of any currency = 100 points of that currency.
 */
class CurrencyService
{
    public const BASE = 'BDT';
    public const POINTS_PER_UNIT = 100;

    /** @param array<string, float> $rates code => BDT per unit; null = load active rates from DB */
    public function __construct(private ?array $rates = null) {}

    public function rates(): array
    {
        if ($this->rates === null) {
            $this->rates = Currency::query()->pluck('rate_to_bdt', 'code')->map(fn ($r) => (float) $r)->all();
            $this->rates[self::BASE] = 1.0;
        }
        return $this->rates;
    }

    public function rate(string $code): float
    {
        $code = strtoupper($code);
        if ($code === self::BASE) return 1.0;
        $r = $this->rates()[$code] ?? null;
        if (! $r || $r <= 0) throw new InvalidArgumentException("No exchange rate for {$code}");
        return (float) $r;
    }

    public function toBase(float $amount, string $from): float { return $amount * $this->rate($from); }
    public function fromBase(float $bdt, string $to): float { return $bdt / $this->rate($to); }

    public function convert(float $amount, string $from, string $to, int $decimals = 2): float
    {
        if (strtoupper($from) === strtoupper($to)) return round($amount, $decimals);
        return round($this->fromBase($this->toBase($amount, $from), $to), $decimals);
    }

    public function amountToPoints(float $amount): int { return (int) floor($amount * self::POINTS_PER_UNIT + 1e-9); }
    public function pointsToAmount(int $points): float { return $points / self::POINTS_PER_UNIT; }

    /** Points keep their real value when a customer moves country: convert via BDT, round down. */
    public function convertPoints(int $points, string $from, string $to): int
    {
        if (strtoupper($from) === strtoupper($to)) return $points;
        $amount = $this->fromBase($this->toBase($this->pointsToAmount($points), $from), $to);
        return $this->amountToPoints($amount);
    }
}
