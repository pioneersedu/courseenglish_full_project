<?php

namespace Tests\Feature;

use App\Models\Agent;
use App\Models\AgentStudent;
use App\Models\City;
use App\Models\Country;
use App\Models\LanguageCourseBooking;
use App\Models\LanguageCourseCategory;
use App\Models\LanguageSchool;
use App\Models\LanguageSchoolBranch;
use App\Models\LanguageSchoolCourse;
use App\Models\ReferralAttribution;
use App\Models\StudentSource;
use App\Models\User;
use App\Models\UserProfile;
use App\Support\BookingStatus;
use Database\Seeders\StudentSourceSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CourseEnglishAgentApiTest extends TestCase
{
    use RefreshDatabase;

    private function agentUser(string $email = 'agent@example.com', string $referralCode = 'AGENT001'): User
    {
        $user = User::factory()->create([
            'email' => $email,
            'password' => Hash::make('password123'),
            'role' => 'lg_agent',
            'status' => 'active',
        ]);
        $user->assignPrimaryRole('lg_agent');

        Agent::create([
            'user_id' => $user->id,
            'referral_code' => $referralCode,
            'status' => 'active',
        ]);

        return $user;
    }

    public function test_agent_can_create_student_with_birth_date_and_list_it(): void
    {
        $this->seed(StudentSourceSeeder::class);

        $agentUser = $this->agentUser();

        Sanctum::actingAs($agentUser, ['app:courseenglish', 'role:lg_agent']);

        $response = $this->postJson('/api/agent/new-student', [
            'name' => 'Md Nazrul Islam',
            'phone' => '+8801712345678',
            'password' => 'password123',
            'birth_date' => '1990-06-15',
            'country' => 'Bangladesh',
        ]);

        $response->assertCreated()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.name', 'Md Nazrul Islam')
            ->assertJsonPath('data.birth_date', '1990-06-15')
            ->assertJsonPath('data.phone', '+8801712345678')
            ->assertJsonPath('data.has_account', true)
            ->assertJsonPath('credentials.phone', '+8801712345678')
            ->assertJsonPath('credentials.password', 'password123');

        $studentUserId = User::query()->where('phone', '+8801712345678')->value('id');

        $this->assertDatabaseHas('user_profiles', [
            'user_id' => $studentUserId,
        ]);

        $agentStudent = AgentStudent::query()->where('phone', '+8801712345678')->first();
        $this->assertNotNull($agentStudent);
        $this->assertSame('1990-06-15', $agentStudent->birth_date?->format('Y-m-d'));
        $this->assertNull($agentStudent->email);

        $list = $this->getJson('/api/agent/students?page=1&per_page=10');

        $list->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.0.birth_date', '1990-06-15')
            ->assertJsonPath('data.0.acc_age', 18);

        $sourceName = $list->json('data.0.student_source.name');
        $this->assertNotSame('Test Agent', $sourceName);
        $this->assertSame($agentUser->name, $sourceName);
    }

    public function test_agent_can_add_student_with_name_only_without_login_account(): void
    {
        $this->seed(StudentSourceSeeder::class);
        $agentUser = $this->agentUser('agent-name-only@example.com', 'AGENTNAME');

        Sanctum::actingAs($agentUser, ['app:courseenglish', 'role:lg_agent']);

        $response = $this->postJson('/api/agent/new-student', [
            'name' => 'kudrat ullah',
        ]);

        $response->assertCreated()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.name', 'kudrat ullah')
            ->assertJsonPath('data.has_account', false)
            ->assertJsonPath('data.student_user_id', null)
            ->assertJsonMissingPath('credentials');

        $this->assertDatabaseHas('agent_students', [
            'name' => 'kudrat ullah',
            'student_user_id' => null,
            'phone' => null,
        ]);

        $this->assertSame(0, User::query()->where('name', 'kudrat ullah')->count());
    }

    public function test_agent_can_list_referral_students_separately_from_managed_students(): void
    {
        $this->seed(StudentSourceSeeder::class);

        $agentUser = $this->agentUser('agent-referrals@example.com', 'AGENTREF01');
        $agent = Agent::query()->where('user_id', $agentUser->id)->firstOrFail();

        Sanctum::actingAs($agentUser, ['app:courseenglish', 'role:lg_agent']);

        $this->postJson('/api/agent/new-student', [
            'name' => 'Managed Student',
            'phone' => '+966511111111',
            'password' => 'password123',
        ])->assertCreated();

        $referralStudent = User::factory()->create([
            'role' => 'lg_student',
            'status' => 'active',
            'name' => 'Referral Student',
            'email' => 'referral-student@example.com',
        ]);
        $referralStudent->assignPrimaryRole('lg_student');

        ReferralAttribution::query()->create([
            'referred_user_id' => $referralStudent->id,
            'referrer_type' => 'agent',
            'referrer_agent_id' => $agent->id,
            'referral_code' => $agent->referral_code,
            'source' => 'link',
            'status' => 'pending',
        ]);

        $managed = $this->getJson('/api/agent/students?scope=my&per_page=10');
        $managed->assertOk()
            ->assertJsonPath('meta.scope', 'my')
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.kind', 'managed')
            ->assertJsonPath('data.0.name', 'Managed Student');

        $referrals = $this->getJson('/api/agent/students?scope=referrals&per_page=10');
        $referrals->assertOk()
            ->assertJsonPath('meta.scope', 'referrals')
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.kind', 'referral')
            ->assertJsonPath('data.0.name', 'Referral Student')
            ->assertJsonPath('data.0.student_user_id', $referralStudent->id)
            ->assertJsonPath('data.0.student_source.name', $agentUser->name);
    }

    public function test_agent_can_view_student_bookings_and_booking_detail_read_only(): void
    {
        $this->seed(StudentSourceSeeder::class);

        $agentUser = $this->agentUser();
        $agent = Agent::query()->where('user_id', $agentUser->id)->firstOrFail();

        Sanctum::actingAs($agentUser, ['app:courseenglish', 'role:lg_agent']);

        $create = $this->postJson('/api/agent/new-student', [
            'name' => 'Booking Student',
            'phone' => '+966555123456',
            'password' => 'password123',
            'birth_date' => '2000-01-12',
            'country' => 'Malaysia',
        ]);

        $create->assertCreated();
        $agentStudentId = $create->json('data.id');
        $studentUserId = $create->json('data.student_user_id');

        $booking = $this->seedLanguageBookingForAgent($studentUserId, $agent->id);

        $detail = $this->getJson("/api/agent/students/{$agentStudentId}");

        $detail->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.student.id', $agentStudentId)
            ->assertJsonPath('data.bookings.0.id', $booking->id)
            ->assertJsonPath('data.bookings.0.type', 'language_course');

        $show = $this->getJson("/api/agent/bookings/language_course/{$booking->id}");

        $show->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.booking.reference_no', $booking->reference_no)
            ->assertJsonPath('data.can_update_status', false)
            ->assertJsonMissingPath('data.allowed_transitions');

        $otherAgent = $this->agentUser('other-agent@example.com', 'AGENT002');
        Sanctum::actingAs($otherAgent, ['app:courseenglish', 'role:lg_agent']);

        $this->getJson("/api/agent/bookings/language_course/{$booking->id}")
            ->assertForbidden();
    }

    public function test_agent_can_list_bookings(): void
    {
        $this->seed(StudentSourceSeeder::class);

        $agentUser = $this->agentUser();
        $agent = Agent::query()->where('user_id', $agentUser->id)->firstOrFail();

        Sanctum::actingAs($agentUser, ['app:courseenglish', 'role:lg_agent']);

        $create = $this->postJson('/api/agent/new-student', [
            'name' => 'List Student',
            'phone' => '+966555987654',
            'password' => 'password123',
        ]);

        $create->assertCreated();
        $studentUserId = $create->json('data.student_user_id');
        $booking = $this->seedLanguageBookingForAgent($studentUserId, $agent->id);

        $list = $this->getJson('/api/agent/bookings?page=1');

        $list->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.0.id', $booking->id)
            ->assertJsonPath('data.0.reference_no', $booking->reference_no);
    }

    public function test_agent_submits_referral_code_change_request_instead_of_direct_update(): void
    {
        $agentUser = $this->agentUser();
        Sanctum::actingAs($agentUser, ['app:courseenglish', 'role:lg_agent']);

        $response = $this->postJson('/api/agent/referrals/code-request', [
            'referral_code' => 'NEWCODE2026',
        ]);

        $response->assertCreated()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.request.requested_code', 'NEWCODE2026')
            ->assertJsonPath('data.request.status', 'pending');

        $this->assertDatabaseHas('agent_referral_code_requests', [
            'requested_code' => 'NEWCODE2026',
            'status' => 'pending',
        ]);

        $agent = Agent::query()->where('user_id', $agentUser->id)->firstOrFail();
        $this->assertSame('AGENT001', $agent->fresh()->referral_code);

        $referrals = $this->getJson('/api/agent/referrals');
        $referrals->assertOk()
            ->assertJsonPath('data.pending_code_request.requested_code', 'NEWCODE2026');
    }

    private function seedLanguageBookingForAgent(int $studentUserId, int $agentId): LanguageCourseBooking
    {
        $country = Country::create([
            'name' => 'United Kingdom',
            'ar_name' => 'UK',
            'slug' => 'uk-agent-test',
            'flag' => 'flags/uk.svg',
            'country_code' => 'GB',
            'currency_code' => 'GBP',
            'is_active' => true,
        ]);

        $city = City::create([
            'country_id' => $country->id,
            'name' => 'London',
            'ar_name' => 'London',
            'slug' => 'london-agent-test',
            'is_active' => true,
        ]);

        $school = LanguageSchool::create([
            'name_en' => 'Agent Test School',
            'name_ar' => 'Agent',
            'slug' => 'agent-test-school',
            'logo_url' => 'schools/test.png',
            'status' => 'active',
        ]);

        $branch = LanguageSchoolBranch::create([
            'school_id' => $school->id,
            'city_id' => $city->id,
            'slug' => 'agent-test-branch',
            'is_active' => 'yes',
        ]);

        $category = LanguageCourseCategory::create([
            'name_en' => 'General',
            'name_ar' => 'General',
            'slug' => 'general-agent-test',
            'is_active' => 'yes',
        ]);

        $course = LanguageSchoolCourse::create([
            'branch_id' => $branch->id,
            'course_category_id' => $category->id,
            'course_name_from_school' => 'Test Course',
            'course_name_from_school_ar' => 'Test',
            'slug' => 'agent-test-course',
            'weekly_fee_1' => 100,
            'week_category_1' => 1,
            'registration_admin_fee' => 50,
            'is_active' => 'yes',
        ]);

        return LanguageCourseBooking::create([
            'reference_no' => 'LC-AGENT-' . uniqid(),
            'user_id' => $studentUserId,
            'language_school_id' => $school->id,
            'course_id' => $course->id,
            'booked_by_agent_id' => $agentId,
            'status' => BookingStatus::PENDING,
            'source' => 'test',
            'contact_name' => 'Booking Student',
            'contact_email' => 'booking-student@example.com',
            'contact_phone' => '+966500000000',
            'weeks' => 2,
            'start_date' => '2026-07-01',
            'subtotal' => 500,
            'total_amount' => 500,
            'display_currency' => 'SAR',
            'pricing_snapshot' => ['total' => 500],
        ]);
    }
}
