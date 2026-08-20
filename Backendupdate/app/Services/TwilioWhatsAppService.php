<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use RuntimeException;

class TwilioWhatsAppService
{
    public function sendText(string $toE164, string $body): void
    {
        $sid = (string) config('services.twilio.account_sid', '');
        $token = (string) config('services.twilio.auth_token', '');
        $from = (string) config('services.twilio.whatsapp_from', '');

        if ($sid === '' || $token === '' || $from === '') {
            if (config('app.debug')) {
                Log::info('Twilio WhatsApp skipped (not configured)', [
                    'to' => $toE164,
                    'body' => $body,
                ]);

                return;
            }

            throw new RuntimeException('WhatsApp messaging is not configured.');
        }

        $to = str_starts_with($toE164, 'whatsapp:') ? $toE164 : 'whatsapp:'.$toE164;
        $fromFormatted = str_starts_with($from, 'whatsapp:') ? $from : 'whatsapp:'.$from;

        $response = Http::withBasicAuth($sid, $token)
            ->asForm()
            ->post("https://api.twilio.com/2010-04-01/Accounts/{$sid}/Messages.json", [
                'From' => $fromFormatted,
                'To' => $to,
                'Body' => $body,
            ]);

        if (! $response->successful()) {
            Log::warning('Twilio WhatsApp send failed', [
                'status' => $response->status(),
                'body' => $response->json() ?: $response->body(),
                'to' => $to,
            ]);

            throw new RuntimeException('Failed to send WhatsApp message.');
        }
    }
}
