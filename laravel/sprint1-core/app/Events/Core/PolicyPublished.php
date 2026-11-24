<?php

namespace App\Events\Core;

use App\Models\Core\Policy;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class PolicyPublished
{
    use Dispatchable, SerializesModels;

    public function __construct(public Policy $policy) {}
}
