<?php

namespace App\Services\Core;

/** Geometry helpers for business zones: circle (center+radius) or polygon. */
class ZoneService
{
    public static function distanceKm(float $lat1, float $lng1, float $lat2, float $lng2): float
    {
        $r = 6371.0;
        $dLat = deg2rad($lat2 - $lat1);
        $dLng = deg2rad($lng2 - $lng1);
        $a = sin($dLat / 2) ** 2 + cos(deg2rad($lat1)) * cos(deg2rad($lat2)) * sin($dLng / 2) ** 2;
        return 2 * $r * asin(min(1, sqrt($a)));
    }

    /** Ray casting; polygon = [[lat,lng],...] */
    public static function inPolygon(float $lat, float $lng, array $polygon): bool
    {
        $inside = false;
        $n = count($polygon);
        for ($i = 0, $j = $n - 1; $i < $n; $j = $i++) {
            [$yi, $xi] = $polygon[$i];
            [$yj, $xj] = $polygon[$j];
            if ((($yi > $lat) !== ($yj > $lat)) && ($lng < ($xj - $xi) * ($lat - $yi) / (($yj - $yi) ?: 1e-12) + $xi)) $inside = ! $inside;
        }
        return $inside;
    }

    public static function contains(array $zone, float $lat, float $lng): bool
    {
        if (! empty($zone['polygon'])) return self::inPolygon($lat, $lng, $zone['polygon']);
        if (isset($zone['center_lat'], $zone['center_lng'], $zone['radius_km'])) {
            return self::distanceKm($zone['center_lat'], $zone['center_lng'], $lat, $lng) <= $zone['radius_km'];
        }
        return false;
    }
}
