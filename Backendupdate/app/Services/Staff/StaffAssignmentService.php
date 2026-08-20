<?php

namespace App\Services\Staff;

use App\Models\LanguageCourseBooking;
use App\Models\OnlineCourseBooking;
use App\Models\Quotation;
use App\Models\StaffStudentAssignment;
use App\Models\User;

class StaffAssignmentService
{
    /**
     * Resolve which counsellor should own a new student booking.
     * Prefer the student's staff assignment; otherwise the default (only) counsellor.
     */
    public function resolveAssigneeForStudent(?User $student = null): ?int
    {
        if ($student) {
            $assignedStaffId = StaffStudentAssignment::query()
                ->where('student_user_id', $student->id)
                ->orderByDesc('id')
                ->value('staff_user_id');

            if ($assignedStaffId) {
                return (int) $assignedStaffId;
            }
        }

        return $this->defaultCounsellorId();
    }

    /**
     * With a single active counsellor, use the first active counsellor account.
     * Optional override: STAFF_DEFAULT_COUNSELLOR_ID / config('staff.default_counsellor_id').
     */
    public function defaultCounsellorId(): ?int
    {
        $configured = (int) config('staff.default_counsellor_id', 0);
        if ($configured > 0) {
            $exists = User::query()
                ->whereKey($configured)
                ->where(function ($query) {
                    $query->where('role', 'counsellor')
                        ->orWhereHas('roles', fn ($roles) => $roles->where('slug', 'counsellor'));
                })
                ->exists();

            if ($exists) {
                return $configured;
            }
        }

        $id = User::query()
            ->where(function ($query) {
                $query->where('role', 'counsellor')
                    ->orWhereHas('roles', fn ($roles) => $roles->where('slug', 'counsellor'));
            })
            ->where(function ($query) {
                $query->where('status', 'active')->orWhereNull('status');
            })
            ->orderBy('id')
            ->value('id');

        return $id ? (int) $id : null;
    }

    public function assignBooking(LanguageCourseBooking|OnlineCourseBooking $booking, ?int $counsellorId): LanguageCourseBooking|OnlineCourseBooking
    {
        $booking->update(['assigned_to' => $counsellorId]);

        return $booking->fresh();
    }

    public function assignQuotation(Quotation $quotation, ?int $counsellorId): Quotation
    {
        $quotation->update(['assigned_to' => $counsellorId]);

        return $quotation->fresh();
    }

    public function counsellorWorkload(): array
    {
        $counsellors = User::query()
            ->where('role', 'counsellor')
            ->where('status', 'active')
            ->orderBy('name')
            ->get(['id', 'name']);

        return $counsellors->map(function (User $user) {
            $language = LanguageCourseBooking::query()
                ->where('assigned_to', $user->id)
                ->whereNotIn('status', ['completed', 'cancelled', 'rejected'])
                ->count();

            $online = OnlineCourseBooking::query()
                ->where('assigned_to', $user->id)
                ->whereNotIn('status', ['completed', 'cancelled', 'rejected'])
                ->count();

            return [
                'id' => $user->id,
                'name' => $user->name,
                'open_bookings' => $language + $online,
            ];
        })->all();
    }
}
