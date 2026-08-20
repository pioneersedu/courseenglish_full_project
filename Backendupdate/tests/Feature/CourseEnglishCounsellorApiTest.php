<?php

namespace Tests\Feature;

use App\Models\Role;
use App\Models\StaffStudentAssignment;
use App\Models\StudentSource;
use App\Models\User;
use Database\Seeders\StudentSourceSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CourseEnglishCounsellorApiTest extends TestCase
{
    use RefreshDatabase;

    private function counsellorUser(): User
    {
        $user = User::factory()->create([
            'email' => 'counsellor@example.com',
            'password' => Hash::make('password123'),
            'role' => 'counsellor',
            'status' => 'active',
        ]);
        $user->assignPrimaryRole('counsellor');

        return $user;
    }

    public function test_counsellor_can_list_assigned_students(): void
    {
        $counsellor = $this->counsellorUser();
        $student = User::factory()->create([
            'role' => 'lg_student',
            'status' => 'active',
        ]);
        $student->assignPrimaryRole('lg_student');

        StaffStudentAssignment::create([
            'staff_user_id' => $counsellor->id,
            'student_user_id' => $student->id,
            'assigned_by' => $counsellor->id,
            'source' => 'created',
        ]);

        Sanctum::actingAs($counsellor, ['app:courseenglish', 'role:counsellor']);

        $response = $this->getJson('/api/counselor/students?page=1&per_page=10');

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.0.id', $student->id)
            ->assertJsonPath('meta.total', 1);
    }

    public function test_counsellor_can_list_student_sources(): void
    {
        $counsellor = $this->counsellorUser();

        Sanctum::actingAs($counsellor, ['app:courseenglish', 'role:counsellor']);

        $response = $this->getJson('/api/counselor/student-sources?locale=en');

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonStructure([
                'data' => [
                    ['id', 'code', 'name', 'commission_percent', 'category'],
                ],
            ]);

        $codes = collect($response->json('data'))->pluck('code')->all();

        $this->assertContains(StudentSource::CODE_MAIN_AGENTS, $codes);
        $this->assertContains(StudentSource::CODE_COUNSELLOR_CREATED, $codes);
    }

    public function test_counsellor_can_create_student_with_profile_fields(): void
    {
        $this->seed(StudentSourceSeeder::class);
        $counsellor = $this->counsellorUser();
        $sourceId = StudentSource::query()->where('code', StudentSource::CODE_MAIN_AGENTS)->value('id');

        Sanctum::actingAs($counsellor, ['app:courseenglish', 'role:counsellor']);

        $response = $this->postJson('/api/counselor/new-student', [
            'name' => 'New Student',
            'password' => 'password123',
            'phone' => '+966500000000',
            'birth_date' => '2000-01-15',
            'country' => 'Saudi Arabia',
            'student_source_id' => $sourceId,
        ]);

        $response->assertCreated()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.name', 'New Student')
            ->assertJsonPath('data.birth_date', '2000-01-15')
            ->assertJsonPath('data.student_source.code', StudentSource::CODE_MAIN_AGENTS)
            ->assertJsonPath('credentials.phone', '+966500000000')
            ->assertJsonPath('credentials.password', 'password123');

        $this->assertDatabaseHas('users', [
            'phone' => '+966500000000',
            'role' => 'lg_student',
        ]);

        $this->assertTrue(
            \Illuminate\Support\Facades\Hash::check(
                'password123',
                \App\Models\User::query()->where('phone', '+966500000000')->value('password')
            )
        );
    }

    public function test_counsellor_can_update_assigned_student(): void
    {
        $this->seed(StudentSourceSeeder::class);
        $counsellor = $this->counsellorUser();
        $student = User::factory()->create([
            'role' => 'lg_student',
            'status' => 'active',
            'name' => 'Old Name',
            'email' => 'student@example.com',
        ]);
        $student->assignPrimaryRole('lg_student');

        StaffStudentAssignment::create([
            'staff_user_id' => $counsellor->id,
            'student_user_id' => $student->id,
            'assigned_by' => $counsellor->id,
            'source' => 'created',
        ]);

        $sourceId = StudentSource::query()->where('code', StudentSource::CODE_COUNSELLOR_CREATED)->value('id');
        $countryId = \App\Models\Country::query()->create([
            'name' => 'Saudi Arabia',
            'ar_name' => 'السعودية',
            'slug' => 'saudi-arabia',
            'country_code' => 'SA',
            'is_active' => true,
        ])->id;
        $student->profile()->create([
            'date_of_birth' => '2000-05-15',
            'nationality_country_id' => $countryId,
            'student_source_id' => $sourceId,
        ]);

        Sanctum::actingAs($counsellor, ['app:courseenglish', 'role:counsellor']);

        $response = $this->putJson("/api/counselor/students/{$student->id}", [
            'name' => 'Updated Name',
            'email' => 'student@example.com',
            'phone' => '+966511111111',
            'birth_date' => '2000-05-15',
            'country' => 'Saudi Arabia',
            'student_source_id' => $sourceId,
        ]);

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.name', 'Updated Name')
            ->assertJsonPath('data.phone', '+966511111111')
            ->assertJsonPath('data.birth_date', '2000-05-15')
            ->assertJsonPath('data.country', 'Saudi Arabia');
    }

    public function test_counsellor_update_preserves_nationality_when_country_unresolved(): void
    {
        $this->seed(StudentSourceSeeder::class);
        $counsellor = $this->counsellorUser();
        $student = User::factory()->create([
            'role' => 'lg_student',
            'status' => 'active',
            'name' => 'Keep Country',
            'email' => 'keepcountry@example.com',
        ]);
        $student->assignPrimaryRole('lg_student');

        StaffStudentAssignment::create([
            'staff_user_id' => $counsellor->id,
            'student_user_id' => $student->id,
            'assigned_by' => $counsellor->id,
            'source' => 'created',
        ]);

        $countryId = \App\Models\Country::query()->create([
            'name' => 'Egypt',
            'ar_name' => 'مصر',
            'slug' => 'egypt',
            'country_code' => 'EG',
            'is_active' => true,
        ])->id;
        $student->profile()->create([
            'date_of_birth' => '1998-02-02',
            'nationality_country_id' => $countryId,
        ]);

        Sanctum::actingAs($counsellor, ['app:courseenglish', 'role:counsellor']);

        $response = $this->putJson("/api/counselor/students/{$student->id}", [
            'name' => 'Keep Country',
            'email' => 'keepcountry@example.com',
            'phone' => '+966500000111',
            'birth_date' => '1998-02-02',
            'country' => 'Not A Real Country Label',
        ]);

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.country', 'Egypt')
            ->assertJsonPath('data.birth_date', '1998-02-02');
    }

    public function test_counsellor_can_filter_other_source_students_by_partner_source(): void
    {
        $this->seed(StudentSourceSeeder::class);
        $counsellor = $this->counsellorUser();

        $badrSourceId = StudentSource::query()->where('code', StudentSource::CODE_MAIN_AGENTS)->value('id');
        $testAgentSourceId = StudentSource::query()->where('code', StudentSource::CODE_PLATFORM_AGENTS)->value('id');

        $badrStudent = User::factory()->create([
            'role' => 'lg_student',
            'status' => 'active',
            'name' => 'Badr Student',
        ]);
        $badrStudent->assignPrimaryRole('lg_student');
        $badrStudent->profile()->create(['student_source_id' => $badrSourceId]);

        $otherStudent = User::factory()->create([
            'role' => 'lg_student',
            'status' => 'active',
            'name' => 'Other Agent Student',
        ]);
        $otherStudent->assignPrimaryRole('lg_student');
        $otherStudent->profile()->create(['student_source_id' => $testAgentSourceId]);

        Sanctum::actingAs($counsellor, ['app:courseenglish', 'role:counsellor']);

        $response = $this->getJson("/api/counselor/students?scope=sources&student_source_id={$badrSourceId}");

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.name', 'Badr Student');
    }

    public function test_counsellor_can_list_partner_sources_for_filter(): void
    {
        $this->seed(StudentSourceSeeder::class);
        $counsellor = $this->counsellorUser();

        Sanctum::actingAs($counsellor, ['app:courseenglish', 'role:counsellor']);

        $response = $this->getJson('/api/counselor/student-sources?locale=en&category=partner');

        $response->assertOk()
            ->assertJsonPath('success', true);

        $codes = collect($response->json('data'))->pluck('code')->all();

        $this->assertContains(StudentSource::CODE_MAIN_AGENTS, $codes);
        $this->assertContains(StudentSource::CODE_PLATFORM_AGENTS, $codes);
        $this->assertNotContains(StudentSource::CODE_COUNSELLOR_CREATED, $codes);
    }
}
