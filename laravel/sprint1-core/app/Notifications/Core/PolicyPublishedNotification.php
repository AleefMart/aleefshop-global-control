<?php

namespace App\Notifications\Core;

use App\Models\Core\Policy;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/** Sent to store admins in the policy's scope so sellers know the rules changed. */
class PolicyPublishedNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(public Policy $policy) {}

    public function via(object $notifiable): array { return ['database', 'mail']; }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject("Updated {$this->policy->title} (v{$this->policy->version})")
            ->line("AleefShop published a new version of the {$this->policy->type} policy.")
            ->action('Read it', url("/admin/core/policies/{$this->policy->id}"));
    }

    public function toArray(object $notifiable): array
    {
        return ['policy_id' => $this->policy->id, 'type' => $this->policy->type, 'version' => $this->policy->version,
            'scope' => $this->policy->scope_type, 'scope_id' => $this->policy->scope_id];
    }
}
