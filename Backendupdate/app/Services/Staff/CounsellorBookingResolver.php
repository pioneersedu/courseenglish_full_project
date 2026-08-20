<?php

namespace App\Services\Staff;

use App\Models\LanguageCourseBooking;
use App\Models\OnlineCourseBooking;
use App\Models\StaffStudentAssignment;
use App\Models\User;
use Illuminate\Validation\ValidationException;

class CounsellorBookingResolver
{
    public function isCounsellor(User $user): bool
    {
        return $user->hasRole('counsellor');
    }

    public function resolveStudentForCounsellor(User $counsellor, int $studentUserId): User
    {
        if (! $this->isCounsellor($counsellor)) {
            throw ValidationException::withMessages([
                'student_user_id' => ['Only counsellors can book on behalf of students.'],
            ]);
        }

        $student = User::query()->find($studentUserId);
        if (! $student || $student->role !== 'lg_student') {
            throw ValidationException::withMessages([
                'student_user_id' => ['Student account not found.'],
            ]);
        }

        if ($this->counsellorCanAccessStudent($counsellor->id, $studentUserId)) {
            return $student;
        }

        if (! $this->isMyStudent($counsellor->id, $studentUserId)) {
            return $student;
        }

        throw ValidationException::withMessages([
            'student_user_id' => ['Selected student is not assigned to you.'],
        ]);
    }

    public function isMyStudent(int $counsellorId, int $studentUserId): bool
    {
        return StaffStudentAssignment::query()
            ->where('staff_user_id', $counsellorId)
            ->where('student_user_id', $studentUserId)
            ->exists();
    }

    public function counsellorCanViewStudent(int $counsellorId, int $studentUserId): bool
    {
        if ($this->counsellorCanAccessStudent($counsellorId, $studentUserId)) {
            return true;
        }

        $student = User::query()->find($studentUserId);

        return $student
            && $student->role === 'lg_student'
            && ! $this->isMyStudent($counsellorId, $studentUserId);
    }

    public function counsellorCanAccessStudent(int $counsellorId, int $studentUserId): bool
    {
        $assigned = StaffStudentAssignment::query()
            ->where('staff_user_id', $counsellorId)
            ->where('student_user_id', $studentUserId)
            ->exists();

        if ($assigned) {
            return true;
        }

        return LanguageCourseBooking::query()
            ->where('user_id', $studentUserId)
            ->where('assigned_to', $counsellorId)
            ->exists()
            || OnlineCourseBooking::query()
                ->where('user_id', $studentUserId)
                ->where('assigned_to', $counsellorId)
                ->exists();
    }
}
