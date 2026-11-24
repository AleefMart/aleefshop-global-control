<?php

namespace App\Support;

use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\ResourceCollection;

/**
 * Standard JSON envelope used by every Core API endpoint (Next.js + Flutter):
 * { success, message, data, meta: {page, per_page, total, last_page}, errors }
 */
trait ApiResponse
{
    protected function ok(mixed $data = null, string $message = 'OK', int $status = 200, array $meta = []): JsonResponse
    {
        if ($data instanceof ResourceCollection && $data->resource instanceof LengthAwarePaginator) {
            $p = $data->resource;
            $meta += ['page' => $p->currentPage(), 'per_page' => $p->perPage(), 'total' => $p->total(), 'last_page' => $p->lastPage()];
            $data = $data->collection;
        }
        return response()->json(['success' => true, 'message' => $message, 'data' => $data, 'meta' => (object) $meta, 'errors' => null], $status);
    }

    protected function fail(string $message, int $status = 422, mixed $errors = null): JsonResponse
    {
        return response()->json(['success' => false, 'message' => $message, 'data' => null, 'meta' => (object) [], 'errors' => $errors], $status);
    }

    protected function perPage(): int
    {
        return max(1, min(100, (int) request('per_page', 20)));
    }
}
