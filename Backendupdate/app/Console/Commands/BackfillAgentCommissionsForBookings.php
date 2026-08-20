<?php

namespace App\Console\Commands;

use App\Models\LanguageCourseBooking;
use App\Models\OnlineCourseBooking;
use App\Services\Referral\ReferralService;
use App\Support\BookingStatus;
use Illuminate\Console\Command;

class BackfillAgentCommissionsForBookings extends Command
{
    protected $signature = 'bookings:backfill-agent-commissions
                            {--paid-only : Only process paid/completed bookings}
                            {--dry-run : Show what would be created without writing}';

    protected $description = 'Create missing agent referral commissions for existing bookings and sync wallets';

    public function handle(ReferralService $referralService): int
    {
        $paidOnly = (bool) $this->option('paid-only');
        $dryRun = (bool) $this->option('dry-run');
        $payable = [BookingStatus::PAID, BookingStatus::COMPLETED];

        $created = 0;
        $syncedAgents = [];

        $process = function (object $booking, string $type) use ($referralService, $dryRun, &$created, &$syncedAgents) {
            $exists = \App\Models\ReferralCommission::query()
                ->where('booking_type', $type)
                ->where('booking_id', $booking->id)
                ->exists();

            if ($exists) {
                return;
            }

            $this->line(sprintf(
                '%s #%d %s status=%s user=%s',
                $type,
                $booking->id,
                $booking->reference_no,
                $booking->status,
                $booking->user_id,
            ));

            if ($dryRun) {
                $created++;

                return;
            }

            $before = \App\Models\ReferralCommission::query()
                ->where('booking_type', $type)
                ->where('booking_id', $booking->id)
                ->exists();

            $referralService->ensureAgentCommissionForBooking($booking, $type);

            $after = \App\Models\ReferralCommission::query()
                ->where('booking_type', $type)
                ->where('booking_id', $booking->id)
                ->first();

            if (! $before && $after) {
                $created++;
                $syncedAgents[(int) $after->referrer_agent_id] = true;
                $this->info("  → commission #{$after->id} amount={$after->commission_amount} {$after->currency}");
            }
        };

        $language = LanguageCourseBooking::query()->orderBy('id');
        if ($paidOnly) {
            $language->whereIn('status', $payable);
        }
        foreach ($language->cursor() as $booking) {
            $process($booking, 'language_course');
        }

        $online = OnlineCourseBooking::query()->orderBy('id');
        if ($paidOnly) {
            $online->whereIn('status', $payable);
        }
        foreach ($online->cursor() as $booking) {
            $process($booking, 'online_course');
        }

        if (! $dryRun) {
            foreach (array_keys($syncedAgents) as $agentId) {
                $agent = \App\Models\Agent::query()->find($agentId);
                if ($agent) {
                    $wallet = $referralService->recalculateAgentWallet($agent);
                    $this->info(sprintf(
                        'Agent #%d wallet earned=%.2f available=%.2f',
                        $agentId,
                        $wallet['earned'],
                        $wallet['available'],
                    ));
                }
            }

            // Also sync wallets for any paid bookings that already had commissions.
            foreach (LanguageCourseBooking::query()->whereIn('status', $payable)->cursor() as $booking) {
                $referralService->syncAgentWalletForBooking('language_course', (int) $booking->id);
            }
            foreach (OnlineCourseBooking::query()->whereIn('status', $payable)->cursor() as $booking) {
                $referralService->syncAgentWalletForBooking('online_course', (int) $booking->id);
            }
        }

        $this->info(($dryRun ? '[dry-run] Would create/check ' : 'Created ').$created.' commission row(s).');

        return self::SUCCESS;
    }
}
