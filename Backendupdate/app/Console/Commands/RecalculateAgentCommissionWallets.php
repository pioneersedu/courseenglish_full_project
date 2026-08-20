<?php

namespace App\Console\Commands;

use App\Models\Agent;
use App\Services\Referral\ReferralService;
use Illuminate\Console\Command;

class RecalculateAgentCommissionWallets extends Command
{
    protected $signature = 'agents:recalculate-commission-wallets {--agent= : Optional agent id}';

    protected $description = 'Normalize agent commissions to GBP and recompute wallet balances';

    public function handle(ReferralService $referralService): int
    {
        $query = Agent::query()->orderBy('id');
        if ($this->option('agent')) {
            $query->whereKey((int) $this->option('agent'));
        }

        $count = 0;
        foreach ($query->cursor() as $agent) {
            $result = $referralService->recalculateAgentWallet($agent);
            $this->line(sprintf(
                'Agent #%d (%s): earned=%.2f GBP available=%.2f GBP',
                $agent->id,
                $agent->referral_code ?: 'n/a',
                $result['earned'],
                $result['available'],
            ));
            $count++;
        }

        $this->info("Recalculated {$count} agent wallet(s).");

        return self::SUCCESS;
    }
}
