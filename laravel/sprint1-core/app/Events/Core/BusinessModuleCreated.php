<?php

namespace App\Events\Core;

use App\Models\Core\BusinessModule;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class BusinessModuleCreated
{
    use Dispatchable, SerializesModels;

    public function __construct(public BusinessModule $module) {}
}
