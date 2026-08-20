<?php

namespace App\Console\Commands;

use App\Models\LanguageCourseBooking;
use App\Models\OnlineCourseBooking;
use App\Models\User;
use App\Services\Staff\StaffAssignmentService;
use Illuminate\Console\Command;

class AssignUnassignedBookingsToCounsellor extends Command
{
    protected $signature = 'bookings:assign-unassigned-to-counsellor
                            {--counsellor= : Optional counsellor user id}
                            {--all : Also reassign bookings already assigned to someone else}
                            {--dry-run : Show counts without updating}';

    protected $description = 'Assign language/online bookings to the default counsellor (fills null assigned_to by default)';

    public function handle(StaffAssignmentService $assignments): int
    {
        $counsellorId = (int) ($this->option('counsellor') ?: 0);
        if ($counsellorId <= 0) {
            $counsellorId = (int) ($assignments->defaultCounsellorId() ?: 0);
        }

        if ($counsellorId <= 0) {
            $this->error('No active counsellor found. Create a counsellor user first.');

            return self::FAILURE;
        }

        $counsellor = User::query()->find($counsellorId);
        if (! $counsellor) {
            $this->error("Counsellor user #{$counsellorId} not found.");

            return self::FAILURE;
        }

        $forceAll = (bool) $this->option('all');
        $dryRun = (bool) $this->option('dry-run');

        $languageQuery = LanguageCourseBooking::query();
        $onlineQuery = OnlineCourseBooking::query();

        if ($forceAll) {
            $languageQuery->where(function ($q) use ($counsellorId) {
                $q->whereNull('assigned_to')->orWhere('assigned_to', '!=', $counsellorId);
            });
            $onlineQuery->where(function ($q) use ($counsellorId) {
                $q->whereNull('assigned_to')->orWhere('assigned_to', '!=', $counsellorId);
            });
        } else {
            $languageQuery->whereNull('assigned_to');
            $onlineQuery->whereNull('assigned_to');
        }

        $languageCount = (clone $languageQuery)->count();
        $onlineCount = (clone $onlineQuery)->count();

        $this->info(sprintf(
            'Target counsellor: #%d (%s)%s',
            $counsellor->id,
            $counsellor->name,
            $dryRun ? ' [dry-run]' : '',
        ));
        $this->line("Language bookings to update: {$languageCount}");
        $this->line("Online bookings to update: {$onlineCount}");

        if ($dryRun) {
            $this->warn('Dry run only — no rows updated.');

            return self::SUCCESS;
        }

        $languageUpdated = $languageQuery->update(['assigned_to' => $counsellorId]);
        $onlineUpdated = $onlineQuery->update(['assigned_to' => $counsellorId]);

        $this->info("Assigned {$languageUpdated} language + {$onlineUpdated} online booking(s).");

        return self::SUCCESS;
    }
}
