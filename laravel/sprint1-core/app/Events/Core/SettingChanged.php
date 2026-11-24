<?php

namespace App\Events\Core;

use App\Models\Core\BusinessSetting;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class SettingChanged
{
    use Dispatchable, SerializesModels;

    public function __construct(public BusinessSetting $setting) {}
}
