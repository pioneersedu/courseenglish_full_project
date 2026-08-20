<?php

namespace Tests\Feature;

use App\Models\City;
use App\Models\Country;
use App\Models\CounsellorFollowup;
use App\Models\LanguageCourseBooking;
use App\Models\LanguageCourseCategory;
use App\Models\LanguageSchool;
use App\Models\LanguageSchoolBranch;
use App\Models\LanguageSchoolCourse;
use App\Models\StudentSource;
use App\Models\User;
use App\Support\BookingStatus;
use App\Support\CounsellorFollowupEnums;
use App\Support\CounsellorFollowupStatus;
use Database\Seeders\StudentSourceSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CounsellorFollowupBookingSyncTest extends TestCase
{
    use RefreshDatabase;

    private function counsellorUser(string $email = 'counsellor@example.com'): User
    {
        $user = User::factory()->create([
            'email' => $email,
            'password' => Hash::make('password123'),
            'role' => 'counsellor',
            'status' => 'active',
        ]);
        $user->assignPrimaryRole('counsellor');

        return $user;
    }

    private function seedLanguageBooking(User $student, int $assignedTo): LanguageCourseBooking
    {
        $suffix = uniqid();

        $country = Country::create([
            'name' => 'United Kingdom',
            'ar_name' => 'UK',
            'slug' => 'uk-followup-sync-'.$suffix,
            'flag' => 'flags/uk.svg',
            'country_code' => strtoupper(substr(md5($suffix), 0, 2)),
            'currency_code' => 'GBP',
            'is_active' => true,
        ]);

        $city = City::create([
            'country_id' => $country->id,
            'name' => 'London',
            'ar_name' => 'London',
            'slug' => 'london-followup-sync-'.$suffix,
            'is_active' => true,
        ]);

        $school = LanguageSchool::create([
            'name_en' => 'CES - Centre of English Studies',
            'name_ar' => 'CES',
            'slug' => 'ces-followup-sync-'.$suffix,
            'logo_url' => 'schools/test.png',
            'status' => 'active',
        ]);

        $branch = LanguageSchoolBranch::create([
            'school_id' => $school->id,
            'city_id' => $city->id,
            'slug' => 'ces-london-followup-sync-'.$suffix,
            'is_active' => 'yes',
        ]);

        $category = LanguageCourseCategory::firstOrCreate(
            ['slug' => 'general-followup-sync-shared'],
            [
                'name_en' => 'General',
                'name_ar' => 'General',
                'is_active' => 'yes',
            ]
        );

        $course = LanguageSchoolCourse::create([
            'branch_id' => $branch->id,
            'course_category_id' => $category->id,
            'course_name_from_school' => 'General English',
            'course_name_from_school_ar' => 'General',
            'slug' => 'general-english-followup-sync-'.$suffix,
            'weekly_fee_1' => 100,
            'week_category_1' => 1,
            'registration_admin_fee' => 50,
            'is_active' => 'yes',
        ]);

        return LanguageCourseBooking::create([
            'reference_no' => 'LCB-SYNC-'.$suffix,
            'user_id' => $student->id,
            'language_school_id' => $school->id,
            'course_id' => $course->id,
            'status' => BookingStatus::PENDING,
            'source' => 'staff_panel',
            'assigned_to' => $assignedTo,
            'contact_name' => $student->name,
            'contact_email' => $student->email,
            'contact_phone' => '+966500000000',
            'weeks' => 8,
            'start_date' => '2026-09-07',
            'course_discount_amount' => 200,
            'accommodation_discount_amount' => 50,
            'pioneers_discount_total' => 37,
            'subtotal' => 800,
            'total_amount' => 800,
            'display_currency' => 'GBP',
            'selection_snapshot' => [
                'course' => ['id' => $course->id, 'name' => 'General English'],
                'weeks' => 8,
                'start_date' => '2026-09-07',
                'insurance_ids' => [],
                'supplement_ids' => [],
                'addon_codes' => [],
            ],
            'pricing_snapshot' => [
                'total' => 800,
                'pioneersCashTotal' => 37,
                'pioneersWaiverTotal' => 75,
                'courseDiscountAmount' => 200,
                'accommodationDiscountAmount' => 50,
                'pioneersCashLines' => [
                    ['code' => 'sim_card', 'label' => 'SIM Card', 'total' => 37],
                ],
                'pioneersWaiverLines' => [
                    ['label' => 'Free E-visa', 'total' => 75],
                ],
            ],
        ]);
    }

    public function test_confirming_booking_with_student_syncs_followup_course_period(): void
    {
        $this->seed(StudentSourceSeeder::class);

        $counsellor = $this->counsellorUser();
        $student = User::factory()->create([
            'role' => 'lg_student',
            'status' => 'active',
            'name' => 'Sync Student',
            'email' => 'sync-student@example.com',
        ]);
        $student->assignPrimaryRole('lg_student');

        $sourceId = StudentSource::query()->where('code', StudentSource::CODE_COUNSELLOR_CREATED)->value('id');

        $followup = CounsellorFollowup::query()->create([
            'student_user_id' => $student->id,
            'assigned_to' => $counsellor->id,
            'created_by' => $counsellor->id,
            'student_type' => CounsellorFollowupEnums::STUDENT_TYPE_SELF_FUNDED,
            'status' => CounsellorFollowupStatus::SENT_QUOTES_ASK_CHOOSE_PAY_INITIAL_FG,
            'name' => $student->name,
            'email' => $student->email,
            'student_source_id' => $sourceId,
            'school_name' => null,
            'start_date' => null,
            'weeks' => null,
            'end_date' => null,
            'discount_total_amount' => null,
        ]);

        $booking = $this->seedLanguageBooking($student, $counsellor->id);

        Sanctum::actingAs($counsellor, ['app:courseenglish', 'role:counsellor']);

        $response = $this->postJson("/api/counselor/bookings/language_course/{$booking->id}/status", [
            'status' => BookingStatus::CONFIRMED_WITH_STUDENT,
        ]);

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.status', BookingStatus::CONFIRMED_WITH_STUDENT);

        $followup->refresh();

        $this->assertSame('CES - Centre of English Studies - London - General English', $followup->school_name);
        $this->assertSame('2026-09-07', optional($followup->start_date)->format('Y-m-d'));
        $this->assertSame(8, $followup->weeks);
        $this->assertSame('2026-11-02', optional($followup->end_date)->format('Y-m-d'));
        $this->assertSame('language_course', $followup->linked_booking_type);
        $this->assertSame($booking->id, (int) $followup->linked_booking_id);
    }

    public function test_checklist_advances_linked_booking_status(): void
    {
        $this->seed(StudentSourceSeeder::class);

        $counsellor = $this->counsellorUser('checklist@example.com');
        $student = User::factory()->create([
            'role' => 'lg_student',
            'status' => 'active',
            'name' => 'Checklist Student',
            'email' => 'checklist-student@example.com',
        ]);
        $student->assignPrimaryRole('lg_student');
        $sourceId = StudentSource::query()->where('code', StudentSource::CODE_COUNSELLOR_CREATED)->value('id');

        $followup = CounsellorFollowup::query()->create([
            'student_user_id' => $student->id,
            'assigned_to' => $counsellor->id,
            'created_by' => $counsellor->id,
            'student_type' => CounsellorFollowupEnums::STUDENT_TYPE_SELF_FUNDED,
            'status' => CounsellorFollowupStatus::SENT_QUOTES_ASK_CHOOSE_PAY_INITIAL_FG,
            'name' => $student->name,
            'email' => $student->email,
            'student_source_id' => $sourceId,
        ]);

        $booking = $this->seedLanguageBooking($student, $counsellor->id);

        Sanctum::actingAs($counsellor, ['app:courseenglish', 'role:counsellor']);

        $this->postJson("/api/counselor/bookings/language_course/{$booking->id}/status", [
            'status' => BookingStatus::CONFIRMED_WITH_STUDENT,
        ])->assertOk();

        // Link agreed course period (required before Initial Pay).
        $this->putJson("/api/counselor/followups/{$followup->id}/course-period", [
            'source' => 'booking',
            'booking_type' => 'language_course',
            'booking_id' => $booking->id,
        ])->assertOk();

        $this->putJson("/api/counselor/followups/{$followup->id}", [
            'student_picked_quote' => 'yes',
            'confirmed_price_accommodation' => 'yes',
        ])->assertOk();

        $this->seed(\Database\Seeders\EmailTemplateSeeder::class);
        \App\Models\EmailTemplate::query()->where('key', 'initial_pay_to_team')->update([
            'to_emails' => ['ops@example.com'],
        ]);
        \Illuminate\Support\Facades\Mail::fake();
        \Illuminate\Support\Facades\Storage::fake('local');

        $file = \Illuminate\Http\UploadedFile::fake()->create('initial-pay.pdf', 100, 'application/pdf');
        $this->post(
            "/api/counselor/followups/{$followup->id}/send-checklist-mail",
            [
                'field' => 'sent_initial_pay_to_team',
                'value' => 'yes',
                'attachments' => [$file],
            ],
            ['Accept' => 'application/json'],
        )->assertOk()
            ->assertJsonPath('data.status', CounsellorFollowupStatus::CONFIRM_INITIAL_PAY_TO_SCHOOL);

        $booking->refresh();
        $this->assertSame(BookingStatus::CONFIRMED_WITH_SCHOOL, $booking->status);

        $this->putJson("/api/counselor/followups/{$followup->id}", [
            'confirm_initial_pay_to_school' => 'yes',
        ])->assertOk()
            ->assertJsonPath('data.status', CounsellorFollowupStatus::ASK_TEAM_CONFIRMATION_OR_VISA);

        $this->putJson("/api/counselor/followups/{$followup->id}", [
            'sent_confirmation_visa_to_student' => 'yes',
            'sent_visa_to_school' => 'yes',
            'sent_full_pay_to_team' => 'yes',
            'sent_flight_details_to_school' => 'no_need',
            'confirm_full_pay_to_school' => 'yes',
        ])->assertOk();

        $booking->refresh();
        $this->assertSame(BookingStatus::PAID, $booking->status);

        $this->putJson("/api/counselor/followups/{$followup->id}", [
            'sent_final_accommodation_to_student' => 'yes',
            'pickup_followup_2_days_before' => 'yes',
            'student_started' => 'yes',
        ])->assertOk();

        $booking->refresh();
        $this->assertSame(BookingStatus::COMPLETED, $booking->status);
    }

    public function test_extend_completes_linked_booking_and_seeds_new_followup(): void
    {
        $this->seed(StudentSourceSeeder::class);

        $counsellor = $this->counsellorUser('extend-sync-c@example.com');
        $student = User::factory()->create([
            'role' => 'lg_student',
            'status' => 'active',
            'name' => 'Extend Sync',
            'email' => 'extend-sync-s@example.com',
        ]);
        $student->assignPrimaryRole('lg_student');
        $sourceId = StudentSource::query()->where('code', StudentSource::CODE_COUNSELLOR_CREATED)->value('id');

        $followup = CounsellorFollowup::query()->create([
            'student_user_id' => $student->id,
            'assigned_to' => $counsellor->id,
            'created_by' => $counsellor->id,
            'student_type' => CounsellorFollowupEnums::STUDENT_TYPE_SELF_FUNDED,
            'status' => CounsellorFollowupStatus::ASK_WANT_TO_EXTEND,
            'name' => $student->name,
            'email' => $student->email,
            'student_source_id' => $sourceId,
            'school_name' => 'Old School',
            'start_date' => '2026-01-01',
            'weeks' => 4,
            'end_date' => '2026-01-29',
            'paid_to_student' => 'yes',
        ]);

        $booking = $this->seedLanguageBooking($student, $counsellor->id);
        $booking->update(['status' => BookingStatus::CONFIRMED_WITH_STUDENT]);
        $followup->update([
            'linked_booking_type' => 'language_course',
            'linked_booking_id' => $booking->id,
            'school_name' => 'CES - Centre of English Studies - London - General English',
            'start_date' => '2026-09-07',
            'weeks' => 8,
            'end_date' => '2026-11-02',
        ]);

        Sanctum::actingAs($counsellor, ['app:courseenglish', 'role:counsellor']);

        $extend = $this->postJson("/api/counselor/followups/{$followup->id}/extend", []);

        $extend->assertCreated();
        $followup->refresh();
        $booking->refresh();

        $this->assertSame(CounsellorFollowupStatus::COMPLETED, $followup->status);
        $this->assertSame(BookingStatus::COMPLETED, $booking->status);
        $this->assertNull($extend->json('data.start_date'));
        $this->assertNull($extend->json('data.weeks'));
        $this->assertNull($extend->json('data.school_name'));
        $this->assertNull($extend->json('data.linked_booking_id'));

        $newId = (int) $extend->json('data.id');
        $detail = $this->getJson("/api/counselor/followups/{$newId}");
        $detail->assertOk();
        $bookingIds = collect($detail->json('data.bookings') ?? [])->pluck('id')->all();
        $this->assertNotContains($booking->id, $bookingIds);
    }

    public function test_rejected_bookings_hidden_from_counsellor_list(): void
    {
        $counsellor = $this->counsellorUser('reject-list@example.com');
        $student = User::factory()->create([
            'role' => 'lg_student',
            'status' => 'active',
            'email' => 'reject-list-student@example.com',
        ]);
        $student->assignPrimaryRole('lg_student');

        $visible = $this->seedLanguageBooking($student, $counsellor->id);
        $rejected = $this->seedLanguageBooking($student, $counsellor->id);
        $rejected->update([
            'status' => BookingStatus::REJECTED,
            'reference_no' => 'LCB-REJECTED-001',
        ]);

        Sanctum::actingAs($counsellor, ['app:courseenglish', 'role:counsellor']);

        $list = $this->getJson('/api/counselor/bookings');
        $list->assertOk();
        $ids = collect($list->json('data'))->pluck('id')->all();
        $this->assertContains($visible->id, $ids);
        $this->assertNotContains($rejected->id, $ids);
    }

    public function test_counsellor_can_update_booking_schedule(): void
    {
        $counsellor = $this->counsellorUser('schedule-edit@example.com');
        $student = User::factory()->create([
            'role' => 'lg_student',
            'status' => 'active',
            'email' => 'schedule-edit-student@example.com',
        ]);
        $student->assignPrimaryRole('lg_student');

        $booking = $this->seedLanguageBooking($student, $counsellor->id);
        $booking->update(['status' => BookingStatus::CONFIRMED_WITH_STUDENT]);

        Sanctum::actingAs($counsellor, ['app:courseenglish', 'role:counsellor']);

        $response = $this->putJson("/api/counselor/bookings/language_course/{$booking->id}/schedule", [
            'start_date' => '2026-10-05',
            'weeks' => 10,
        ]);

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.start_date', '2026-10-05')
            ->assertJsonPath('data.weeks', 10);

        $booking->refresh();
        $this->assertSame('2026-10-05', optional($booking->start_date)->format('Y-m-d'));
        $this->assertSame(10, (int) $booking->weeks);
    }

    public function test_attach_booking_as_course_period_confirms_and_links(): void
    {
        $this->seed(StudentSourceSeeder::class);

        $counsellor = $this->counsellorUser('attach-course@example.com');
        $student = User::factory()->create([
            'role' => 'lg_student',
            'status' => 'active',
            'name' => 'Attach Course',
            'email' => 'attach-course-s@example.com',
        ]);
        $student->assignPrimaryRole('lg_student');
        $sourceId = StudentSource::query()->where('code', StudentSource::CODE_COUNSELLOR_CREATED)->value('id');

        $followup = CounsellorFollowup::query()->create([
            'student_user_id' => $student->id,
            'assigned_to' => $counsellor->id,
            'created_by' => $counsellor->id,
            'student_type' => CounsellorFollowupEnums::STUDENT_TYPE_SELF_FUNDED,
            'status' => CounsellorFollowupStatus::SENT_QUOTES_ASK_CHOOSE_PAY_INITIAL_FG,
            'name' => $student->name,
            'email' => $student->email,
            'student_source_id' => $sourceId,
        ]);

        $booking = $this->seedLanguageBooking($student, $counsellor->id);

        Sanctum::actingAs($counsellor, ['app:courseenglish', 'role:counsellor']);

        $response = $this->putJson("/api/counselor/followups/{$followup->id}/course-period", [
            'source' => 'booking',
            'booking_type' => 'language_course',
            'booking_id' => $booking->id,
        ]);

        $response->assertOk()
            ->assertJsonPath('data.linked_booking_id', $booking->id)
            ->assertJsonPath('data.linked_booking_type', 'language_course')
            ->assertJsonPath('data.start_date', '2026-09-07')
            ->assertJsonPath('data.weeks', 8);

        $booking->refresh();
        $this->assertSame(BookingStatus::CONFIRMED_WITH_STUDENT, $booking->status);
        $this->assertSame(
            'CES - Centre of English Studies - London - General English',
            $response->json('data.school_name'),
        );
    }

    public function test_switch_course_period_booking_demotes_previous(): void
    {
        $this->seed(StudentSourceSeeder::class);

        $counsellor = $this->counsellorUser('switch-course@example.com');
        $student = User::factory()->create([
            'role' => 'lg_student',
            'status' => 'active',
            'name' => 'Switch Course',
            'email' => 'switch-course-s@example.com',
        ]);
        $student->assignPrimaryRole('lg_student');
        $sourceId = StudentSource::query()->where('code', StudentSource::CODE_COUNSELLOR_CREATED)->value('id');

        $followup = CounsellorFollowup::query()->create([
            'student_user_id' => $student->id,
            'assigned_to' => $counsellor->id,
            'created_by' => $counsellor->id,
            'student_type' => CounsellorFollowupEnums::STUDENT_TYPE_SELF_FUNDED,
            'status' => CounsellorFollowupStatus::SENT_QUOTES_ASK_CHOOSE_PAY_INITIAL_FG,
            'name' => $student->name,
            'email' => $student->email,
            'student_source_id' => $sourceId,
        ]);

        $first = $this->seedLanguageBooking($student, $counsellor->id);
        $second = $this->seedLanguageBooking($student, $counsellor->id);

        Sanctum::actingAs($counsellor, ['app:courseenglish', 'role:counsellor']);

        $this->putJson("/api/counselor/followups/{$followup->id}/course-period", [
            'source' => 'booking',
            'booking_type' => 'language_course',
            'booking_id' => $first->id,
        ])->assertOk();

        $this->putJson("/api/counselor/followups/{$followup->id}/course-period", [
            'source' => 'booking',
            'booking_type' => 'language_course',
            'booking_id' => $second->id,
        ])->assertOk()
            ->assertJsonPath('data.linked_booking_id', $second->id);

        $first->refresh();
        $second->refresh();
        $this->assertSame(BookingStatus::PENDING, $first->status);
        $this->assertSame(BookingStatus::CONFIRMED_WITH_STUDENT, $second->status);
    }

    public function test_manual_course_period_unlinks_and_demotes_booking(): void
    {
        $this->seed(StudentSourceSeeder::class);

        $counsellor = $this->counsellorUser('manual-course@example.com');
        $student = User::factory()->create([
            'role' => 'lg_student',
            'status' => 'active',
            'name' => 'Manual Course',
            'email' => 'manual-course-s@example.com',
        ]);
        $student->assignPrimaryRole('lg_student');
        $sourceId = StudentSource::query()->where('code', StudentSource::CODE_COUNSELLOR_CREATED)->value('id');

        $followup = CounsellorFollowup::query()->create([
            'student_user_id' => $student->id,
            'assigned_to' => $counsellor->id,
            'created_by' => $counsellor->id,
            'student_type' => CounsellorFollowupEnums::STUDENT_TYPE_SELF_FUNDED,
            'status' => CounsellorFollowupStatus::SENT_QUOTES_ASK_CHOOSE_PAY_INITIAL_FG,
            'name' => $student->name,
            'email' => $student->email,
            'student_source_id' => $sourceId,
        ]);

        $booking = $this->seedLanguageBooking($student, $counsellor->id);

        Sanctum::actingAs($counsellor, ['app:courseenglish', 'role:counsellor']);

        $this->putJson("/api/counselor/followups/{$followup->id}/course-period", [
            'source' => 'booking',
            'booking_type' => 'language_course',
            'booking_id' => $booking->id,
        ])->assertOk();

        $response = $this->putJson("/api/counselor/followups/{$followup->id}/course-period", [
            'source' => 'manual',
            'school' => 'Bayswater',
            'city' => 'London',
            'course' => 'Standard General English',
            'start_date' => '2026-08-17',
            'weeks' => 12,
        ]);

        $response->assertOk()
            ->assertJsonPath('data.school_name', 'Bayswater - London - Standard General English')
            ->assertJsonPath('data.start_date', '2026-08-17')
            ->assertJsonPath('data.weeks', 12)
            ->assertJsonPath('data.linked_booking_id', null)
            ->assertJsonPath('data.linked_booking_type', 'manual');

        $booking->refresh();
        $this->assertSame(BookingStatus::PENDING, $booking->status);
    }
}
