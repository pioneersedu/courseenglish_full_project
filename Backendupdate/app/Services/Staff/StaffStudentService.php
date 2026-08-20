<?php

namespace App\Services\Staff;

use App\Models\Country;
use App\Models\CounsellorFollowup;
use App\Models\LanguageCourseBooking;
use App\Models\OnlineCourseBooking;
use App\Models\Role;
use App\Models\StaffStudentAssignment;
use App\Models\StudentSource;
use App\Models\User;
use App\Models\UserProfile;
use App\Services\Student\StudentSourceService;
use App\Support\PhoneNumber;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class StaffStudentService
{
    public function __construct(
        private readonly StudentSourceService $studentSourceService,
    ) {
    }

    public function paginate(Request $request, ?int $staffUserId = null): LengthAwarePaginator
    {
        $scope = trim((string) $request->query('scope', ''));

        if ($scope === 'my' && $staffUserId) {
            return $this->paginateMyStudents($request, $staffUserId);
        }

        if ($scope === 'platform' && $staffUserId) {
            return $this->paginatePlatformStudents($request, $staffUserId);
        }

        if ($scope === 'sources' && $staffUserId) {
            return $this->paginateOtherSourceStudents($request, $staffUserId);
        }

        if ($scope === 'all' && $staffUserId) {
            return $this->paginateAllStudents($request, $staffUserId);
        }

        return $this->paginateLegacy($request, $staffUserId);
    }

    /** Merge my + platform + partner-source students for counselor quote picker. */
    public function paginateAllStudents(Request $request, int $staffUserId): LengthAwarePaginator
    {
        $search = trim((string) $request->query('search', ''));

        $query = User::query()
            ->where('role', 'lg_student')
            ->tap(fn ($q) => $this->applyStudentSearch($q, $search))
            ->latest('id');

        $perPage = max(1, min(200, (int) $request->query('per_page', 50)));

        return $query->with(['studentSource', 'profile.nationalityCountry', 'profile.studentSource', 'staffAssignments' => fn ($q) => $q->where('staff_user_id', $staffUserId)])
            ->paginate($perPage)
            ->withQueryString();
    }

    /** @param  \Illuminate\Database\Eloquent\Builder<\App\Models\User>  $query */
    private function applyStudentSearch($query, string $search): void
    {
        if ($search === '') {
            return;
        }

        $query->where(function ($inner) use ($search) {
            $inner->where('name', 'like', "%{$search}%")
                ->orWhere('phone', 'like', "%{$search}%")
                ->orWhereHas('studentSource', function ($source) use ($search) {
                    $source->where('name', 'like', "%{$search}%")
                        ->orWhere('name_ar', 'like', "%{$search}%");
                })
                ->orWhereHas('profile.studentSource', function ($source) use ($search) {
                    $source->where('name', 'like', "%{$search}%")
                        ->orWhere('name_ar', 'like', "%{$search}%");
                });
        });
    }

    public function paginateMyStudents(Request $request, int $staffUserId): LengthAwarePaginator
    {
        $search = trim((string) $request->query('search', ''));

        $query = User::query()
            ->where('role', 'lg_student')
            ->whereIn('id', function ($sub) use ($staffUserId) {
                $sub->select('student_user_id')
                    ->from('staff_student_assignments')
                    ->where('staff_user_id', $staffUserId);
            })
            ->tap(fn ($q) => $this->applyStudentSearch($q, $search))
            ->latest('id');

        $perPage = max(1, min(100, (int) $request->query('per_page', 25)));

        return $query->with(['studentSource', 'profile.nationalityCountry', 'profile.studentSource', 'staffAssignments' => fn ($q) => $q->where('staff_user_id', $staffUserId)])
            ->paginate($perPage)
            ->withQueryString();
    }

    public function paginateOtherSourceStudents(Request $request, int $staffUserId): LengthAwarePaginator
    {
        $search = trim((string) $request->query('search', ''));
        $studentSourceId = (int) $request->query('student_source_id');

        $query = User::query()
            ->where('role', 'lg_student')
            ->whereNotIn('id', function ($sub) use ($staffUserId) {
                $sub->select('student_user_id')
                    ->from('staff_student_assignments')
                    ->where('staff_user_id', $staffUserId);
            })
            ->where(function ($q) use ($studentSourceId) {
                $q->whereHas('studentSource', function ($source) use ($studentSourceId) {
                    $source->where('category', StudentSource::CATEGORY_PARTNER);
                    if ($studentSourceId > 0) {
                        $source->where('student_sources.id', $studentSourceId);
                    }
                })->orWhere(function ($legacy) use ($studentSourceId) {
                    $legacy->whereNull('student_source_id')
                        ->whereHas('profile', function ($profile) use ($studentSourceId) {
                            $profile->whereHas('studentSource', function ($source) {
                                $source->where('category', StudentSource::CATEGORY_PARTNER);
                            });
                            if ($studentSourceId > 0) {
                                $profile->where('student_source_id', $studentSourceId);
                            }
                        });
                });
            })
            ->tap(fn ($q) => $this->applyStudentSearch($q, $search))
            ->latest('id');

        $perPage = max(1, min(100, (int) $request->query('per_page', 25)));

        return $query->with(['studentSource', 'profile.nationalityCountry', 'profile.studentSource'])
            ->paginate($perPage)
            ->withQueryString();
    }

    public function paginatePlatformStudents(Request $request, int $staffUserId): LengthAwarePaginator
    {
        $search = trim((string) $request->query('search', ''));

        $query = User::query()
            ->where('role', 'lg_student')
            ->whereNotIn('id', function ($sub) use ($staffUserId) {
                $sub->select('student_user_id')
                    ->from('staff_student_assignments')
                    ->where('staff_user_id', $staffUserId);
            })
            ->where(function ($q) {
                $q->whereNull('student_source_id')
                    ->orWhereHas('studentSource', function ($source) {
                        $source->where('category', StudentSource::CATEGORY_ORGANIC);
                    });
            })
            ->tap(fn ($q) => $this->applyStudentSearch($q, $search))
            ->latest('id');

        $perPage = max(1, min(100, (int) $request->query('per_page', 25)));

        return $query->with(['studentSource', 'profile.nationalityCountry', 'profile.studentSource'])
            ->paginate($perPage)
            ->withQueryString();
    }

    private function paginateLegacy(Request $request, ?int $staffUserId = null): LengthAwarePaginator
    {
        $search = trim((string) $request->query('search', ''));
        $counsellorId = $request->query('counsellor_id');

        $query = User::query()
            ->where('role', 'lg_student')
            ->when($search !== '', function ($q) use ($search) {
                $q->where(function ($inner) use ($search) {
                    $inner->where('name', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%")
                        ->orWhere('phone', 'like', "%{$search}%");
                });
            })
            ->when($staffUserId, function ($q) use ($staffUserId) {
                $q->where(function ($inner) use ($staffUserId) {
                    $inner->whereIn('id', function ($sub) use ($staffUserId) {
                        $sub->select('student_user_id')
                            ->from('staff_student_assignments')
                            ->where('staff_user_id', $staffUserId);
                    })->orWhereIn('id', function ($sub) use ($staffUserId) {
                        $sub->select('user_id')
                            ->from('language_course_bookings')
                            ->where('assigned_to', $staffUserId)
                            ->whereNotNull('user_id');
                    })->orWhereIn('id', function ($sub) use ($staffUserId) {
                        $sub->select('user_id')
                            ->from('online_course_bookings')
                            ->where('assigned_to', $staffUserId)
                            ->whereNotNull('user_id');
                    });
                });
            })
            ->when($counsellorId, function ($q) use ($counsellorId) {
                $q->whereIn('id', function ($sub) use ($counsellorId) {
                    $sub->select('student_user_id')
                        ->from('staff_student_assignments')
                        ->where('staff_user_id', $counsellorId);
                });
            })
            ->latest('id');

        $perPage = max(1, min(100, (int) $request->query('per_page', 25)));

        return $query->with(['profile.nationalityCountry'])->paginate($perPage)->withQueryString();
    }

    public function countForStaff(?int $staffUserId = null): int
    {
        if ($staffUserId === null) {
            return User::query()->where('role', 'lg_student')->count();
        }

        return User::query()
            ->where('role', 'lg_student')
            ->where(function ($q) use ($staffUserId) {
                $q->whereIn('id', function ($sub) use ($staffUserId) {
                    $sub->select('student_user_id')
                        ->from('staff_student_assignments')
                        ->where('staff_user_id', $staffUserId);
                });
            })
            ->count();
    }

    public function createStudent(User $staff, array $data, string $source = 'created', bool $autoFollowup = true): User
    {
        return DB::transaction(function () use ($staff, $data, $source, $autoFollowup) {
            $plainPassword = filled($data['password'] ?? null)
                ? (string) $data['password']
                : Str::password(12);

            $email = filled($data['email'] ?? null) ? strtolower(trim((string) $data['email'])) : null;
            $phone = PhoneNumber::normalize($data['phone'] ?? null);

            $student = User::create([
                'name' => $data['name'],
                'email' => $email,
                'phone' => $phone,
                'status' => 'active',
                'role' => 'lg_student',
                'password' => Hash::make($plainPassword),
            ]);

            $roleId = Role::query()->where('slug', 'lg_student')->value('id');
            if ($roleId) {
                $student->roles()->syncWithoutDetaching([$roleId]);
            }

            StaffStudentAssignment::firstOrCreate(
                [
                    'staff_user_id' => $staff->id,
                    'student_user_id' => $student->id,
                ],
                [
                    'assigned_by' => $staff->id,
                    'source' => $source,
                ],
            );

            $nationalityCountry = $this->resolveCountry($data['country'] ?? null);
            $birthDate = filled($data['birth_date'] ?? null) ? $data['birth_date'] : null;

            if (! empty($data['student_source_id'])) {
                $this->studentSourceService->assignForCounsellorCreate(
                    $student,
                    (int) $data['student_source_id'],
                    $staff,
                );
            } else {
                $default = $this->studentSourceService->findByCode(StudentSource::CODE_COUNSELLOR_CREATED);
                if ($default) {
                    $this->studentSourceService->assignToUser(
                        $student,
                        $default,
                        $staff,
                        [
                            'channel' => 'counsellor_create',
                            'counsellor_id' => $staff->id,
                        ],
                        'counsellor_create',
                        \App\Support\StudentSourceType::MANUAL,
                    );
                }
            }

            UserProfile::query()->updateOrCreate(
                ['user_id' => $student->id],
                [
                    'date_of_birth' => $birthDate,
                    'nationality_country_id' => $nationalityCountry?->id,
                ],
            );

            $student = $student->fresh(['studentSource', 'profile.nationalityCountry', 'profile.studentSource']);

            if ($autoFollowup) {
                app(CounsellorFollowupService::class)->syncAutoFollowupForStudent($student, $staff);
            }

            return $student;
        });
    }

    private function resolveCountry(?string $value): ?Country
    {
        $value = trim((string) $value);
        if ($value === '') {
            return null;
        }

        $slug = Str::slug($value);

        return Country::query()
            ->where(function ($q) use ($value, $slug) {
                $q->where('name', $value)
                    ->orWhere('ar_name', $value)
                    ->orWhere('slug', $slug);
            })
            ->first();
    }

    public function assignStudent(int $studentUserId, int $counsellorId, User $assignedBy): StaffStudentAssignment
    {
        return StaffStudentAssignment::updateOrCreate(
            [
                'staff_user_id' => $counsellorId,
                'student_user_id' => $studentUserId,
            ],
            [
                'assigned_by' => $assignedBy->id,
                'source' => 'manual',
            ],
        );
    }

    public function isMyStudent(int $counsellorId, int $studentUserId): bool
    {
        return StaffStudentAssignment::query()
            ->where('staff_user_id', $counsellorId)
            ->where('student_user_id', $studentUserId)
            ->exists();
    }

    public function updateStudent(User $student, array $data, int $counsellorId): User
    {
        if ($student->role !== 'lg_student') {
            throw new \InvalidArgumentException('User is not a student.');
        }

        if (! $this->isMyStudent($counsellorId, $student->id)) {
            throw new \InvalidArgumentException('Student is not assigned to this counsellor.');
        }

        $counsellor = User::query()->find($counsellorId);

        return DB::transaction(function () use ($student, $data, $counsellor) {
            $update = [
                'name' => $data['name'],
            ];
            if (array_key_exists('email', $data)) {
                $update['email'] = filled($data['email']) ? strtolower($data['email']) : null;
            }
            if (array_key_exists('phone', $data)) {
                $update['phone'] = filled($data['phone'] ?? null) ? $data['phone'] : null;
            }
            $student->update($update);

            $profile = $student->profile ?: new UserProfile(['user_id' => $student->id]);

            if (array_key_exists('birth_date', $data)) {
                $profile->date_of_birth = filled($data['birth_date']) ? $data['birth_date'] : null;
            }

            if (array_key_exists('country', $data)) {
                if (filled($data['country'])) {
                    $nationalityCountry = $this->resolveCountry($data['country']);
                    // Only update when the country resolves — never wipe on a bad label match.
                    if ($nationalityCountry) {
                        $profile->nationality_country_id = $nationalityCountry->id;
                    }
                } else {
                    $profile->nationality_country_id = null;
                }
            }

            $profile->save();

            if (! empty($data['student_source_id'])) {
                $source = $this->studentSourceService->findById((int) $data['student_source_id']);
                if ($source?->is_selectable) {
                    $this->studentSourceService->assignToUser(
                        $student,
                        $source,
                        $counsellor,
                        ['channel' => 'counsellor_update'],
                        'counsellor_update',
                        \App\Support\StudentSourceType::MANUAL,
                    );
                }
            }

            return $student->fresh(['studentSource', 'profile.nationalityCountry', 'profile.studentSource']);
        });
    }

    /** @return array<string, mixed> */
    public function mapStudentPayload(
        User $student,
        int $counsellorId,
        ?string $locale = 'en',
        ?array $overrides = null,
    ): array {
        $student->loadMissing(['studentSource', 'profile.nationalityCountry', 'profile.studentSource']);

        $assignment = StaffStudentAssignment::query()
            ->where('staff_user_id', $counsellorId)
            ->where('student_user_id', $student->id)
            ->first();

        $bookingsCount = LanguageCourseBooking::query()
            ->where('user_id', $student->id)
            ->where('assigned_to', $counsellorId)
            ->count()
            + OnlineCourseBooking::query()
                ->where('user_id', $student->id)
                ->where('assigned_to', $counsellorId)
                ->count();

        $birthDate = $student->profile?->date_of_birth;
        $source = $student->resolveStudentSource();

        if ($overrides !== null && array_key_exists('latest_followup_id', $overrides)) {
            $latestFollowupId = $overrides['latest_followup_id'];
        } else {
            $latestFollowupId = CounsellorFollowup::query()
                ->where('student_user_id', $student->id)
                ->orderByDesc('updated_at')
                ->orderByDesc('id')
                ->value('id');
        }

        return [
            'id' => $student->id,
            'student_user_id' => $student->id,
            'name' => $student->name,
            'email' => $student->email,
            'phone' => $student->phone,
            'birth_date' => optional($birthDate)->format('Y-m-d'),
            'acc_age' => $this->mapAccAge($birthDate),
            'country' => $student->profile?->nationalityCountry?->name,
            'source_type' => $student->source_type,
            'student_source' => $this->studentSourceService->mapSourcePayloadForUser(
                $source,
                $student,
                $locale,
            ),
            'is_mine' => (bool) $assignment,
            'assignment_source' => $assignment?->source,
            'bookings_count' => $bookingsCount,
            'latest_followup_id' => $latestFollowupId ? (int) $latestFollowupId : null,
            'created_at' => $student->created_at?->toIso8601String(),
        ];
    }

    /**
     * @param  Collection<int, int|string>|iterable<int|string>  $studentIds
     * @return array<int, int> student_user_id => latest followup id
     */
    public function latestFollowupIdsForStudents(iterable $studentIds): array
    {
        $ids = Collection::wrap($studentIds)
            ->map(fn ($id) => (int) $id)
            ->filter()
            ->unique()
            ->values();

        if ($ids->isEmpty()) {
            return [];
        }

        $rows = CounsellorFollowup::query()
            ->whereIn('student_user_id', $ids)
            ->orderByDesc('updated_at')
            ->orderByDesc('id')
            ->get(['id', 'student_user_id']);

        $map = [];
        foreach ($rows as $row) {
            $sid = (int) $row->student_user_id;
            if (! array_key_exists($sid, $map)) {
                $map[$sid] = (int) $row->id;
            }
        }

        return $map;
    }

    private function mapAccAge(mixed $birthDate): ?int
    {
        if ($birthDate === null || $birthDate === '') {
            return null;
        }

        try {
            $dob = $birthDate instanceof \DateTimeInterface
                ? $birthDate
                : new \DateTimeImmutable((string) $birthDate);
        } catch (\Throwable) {
            return null;
        }

        $age = $dob->diff(now())->y;

        if ($age >= 18) {
            return 18;
        }

        if ($age >= 17) {
            return 17;
        }

        return 16;
    }
}
