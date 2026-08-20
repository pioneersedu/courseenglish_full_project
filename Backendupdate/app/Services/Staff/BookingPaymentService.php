<?php

namespace App\Services\Staff;

use App\Models\BookingPaymentEvent;
use App\Models\LanguageCourseBooking;
use App\Models\OnlineCourseBooking;
use App\Models\User;
use App\Support\BookingStatus;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class BookingPaymentService
{
    /** @return list<string> */
    public function allowedTransitions(string $currentStatus, bool $isTeam, bool $counsellorFreeChoice = false): array
    {
        if ($counsellorFreeChoice && ! $isTeam) {
            return array_values(array_unique(array_filter(
                array_merge(BookingStatus::WORKFLOW, [BookingStatus::CONFIRMED]),
                fn (string $status) => $status !== $currentStatus,
            )));
        }

        $terminal = [BookingStatus::REJECTED, BookingStatus::CANCELLED];

        $map = [
            BookingStatus::PENDING => [
                BookingStatus::CONFIRMED_WITH_STUDENT,
                BookingStatus::REJECTED,
                BookingStatus::CANCELLED,
            ],
            BookingStatus::CONFIRMED_WITH_STUDENT => [
                BookingStatus::CONFIRMED_WITH_SCHOOL,
                ...$terminal,
            ],
            BookingStatus::CONFIRMED_WITH_SCHOOL => [
                BookingStatus::READY_FOR_PAYMENT,
                ...$terminal,
            ],
            BookingStatus::READY_FOR_PAYMENT => [
                BookingStatus::PAID,
                ...$terminal,
            ],
            BookingStatus::PAID => [BookingStatus::COMPLETED],
            BookingStatus::COMPLETED => [],
            BookingStatus::REJECTED => [],
            BookingStatus::CANCELLED => [],
            // Legacy bookings already marked "confirmed"
            BookingStatus::CONFIRMED => [
                BookingStatus::CONFIRMED_WITH_STUDENT,
                BookingStatus::CONFIRMED_WITH_SCHOOL,
                BookingStatus::READY_FOR_PAYMENT,
                BookingStatus::PAID,
                ...$terminal,
            ],
        ];

        $allowed = $map[$currentStatus] ?? [];

        if ($isTeam) {
            $allowed = array_values(array_unique(array_merge($allowed, BookingStatus::ALL)));
        }

        return $allowed;
    }

    public function updateStatus(
        LanguageCourseBooking|OnlineCourseBooking $booking,
        string $type,
        User $actor,
        string $newStatus,
        array $paymentData = [],
        bool $isTeam = false,
        bool $counsellorFreeChoice = false,
    ): LanguageCourseBooking|OnlineCourseBooking {
        $current = $booking->status;

        if (! in_array($newStatus, $this->allowedTransitions($current, $isTeam, $counsellorFreeChoice), true) && $newStatus !== $current) {
            throw ValidationException::withMessages([
                'status' => 'Cannot change status from '.BookingStatus::label($current).' to '.BookingStatus::label($newStatus).'.',
            ]);
        }

        $updates = ['status' => $newStatus];

        if ($newStatus === BookingStatus::PAID) {
            $updates['paid_at'] = now();
            $updates['payment_method'] = $paymentData['payment_method'] ?? $booking->payment_method ?? 'bank_transfer';
            $updates['payment_reference'] = $paymentData['payment_reference'] ?? $booking->payment_reference;
            $updates['payment_notes'] = $paymentData['payment_notes'] ?? $booking->payment_notes;
        }

        if (! empty($paymentData['payment_reference'])) {
            $updates['payment_reference'] = $paymentData['payment_reference'];
        }

        if (! empty($paymentData['payment_notes'])) {
            $updates['payment_notes'] = $paymentData['payment_notes'];
        }

        if (! empty($paymentData['payment_method'])) {
            $updates['payment_method'] = $paymentData['payment_method'];
        }

        if ($paymentData['payment_proof'] ?? null instanceof UploadedFile) {
            $updates['payment_proof_path'] = $this->storeProof($paymentData['payment_proof'], $booking, $type);
        }

        if ($isTeam && ($paymentData['verify_payment'] ?? false) && $newStatus === BookingStatus::COMPLETED) {
            $updates['payment_verified_by'] = $actor->id;
            $updates['payment_verified_at'] = now();
        }

        if (! empty($paymentData['notes'])) {
            $updates['notes'] = $paymentData['notes'];
        }

        $booking->update($updates);

        if ($newStatus !== $current) {
            $normalizedType = app(\App\Services\Referral\ReferralService::class)
                ->normalizeBookingType($type);

            BookingPaymentEvent::create([
                'booking_type' => $normalizedType,
                'booking_id' => $booking->id,
                'user_id' => $actor->id,
                'old_status' => $current,
                'new_status' => $newStatus,
                'note' => $paymentData['note'] ?? null,
                'meta' => [
                    'payment_reference' => $updates['payment_reference'] ?? null,
                ],
            ]);

            $referralService = app(\App\Services\Referral\ReferralService::class);

            // Staff/counsellor bookings may never have created a commission row — ensure one
            // exists before wallet sync when the booking becomes payable.
            if (in_array($newStatus, [BookingStatus::PAID, BookingStatus::COMPLETED], true)) {
                $referralService->ensureAgentCommissionForBooking($booking->fresh(), $normalizedType);
            }

            // Keep agent commission wallet in sync (earned/available only for paid/completed).
            $referralService->syncAgentWalletForBooking($normalizedType, (int) $booking->id);

            if ($newStatus === BookingStatus::CONFIRMED_WITH_STUDENT) {
                try {
                    app(CounsellorFollowupService::class)
                        ->syncCoursePeriodFromConfirmedBooking($booking->fresh(['school']), $actor);
                } catch (\Throwable $e) {
                    report($e);
                }
            }
        }

        return $booking->fresh();
    }

    public function recentEvents(?int $assignedTo = null, int $limit = 10)
    {
        return BookingPaymentEvent::query()
            ->with('user')
            ->when($assignedTo, function ($query) use ($assignedTo) {
                $query->where(function ($q) use ($assignedTo) {
                    $q->where(function ($inner) use ($assignedTo) {
                        $inner->where('booking_type', 'language_course')
                            ->whereIn('booking_id', function ($sub) use ($assignedTo) {
                                $sub->select('id')
                                    ->from('language_course_bookings')
                                    ->where('assigned_to', $assignedTo);
                            });
                    })->orWhere(function ($inner) use ($assignedTo) {
                        $inner->where('booking_type', 'online_course')
                            ->whereIn('booking_id', function ($sub) use ($assignedTo) {
                                $sub->select('id')
                                    ->from('online_course_bookings')
                                    ->where('assigned_to', $assignedTo);
                            });
                    });
                });
            })
            ->latest('id')
            ->limit($limit)
            ->get();
    }

    private function storeProof(UploadedFile $file, LanguageCourseBooking|OnlineCourseBooking $booking, string $type): string
    {
        $dir = "booking-payments/{$type}/{$booking->id}";

        return $file->store($dir, 'public');
    }
}
