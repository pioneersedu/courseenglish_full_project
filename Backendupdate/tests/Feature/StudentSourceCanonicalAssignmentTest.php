<?php

namespace Tests\Feature;

use App\Models\Agent;
use App\Models\StaffStudentAssignment;
use App\Models\StudentSource;
use App\Models\User;
use App\Support\StudentSourceType;
use Database\Seeders\StudentSourceSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class StudentSourceCanonicalAssignmentTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(StudentSourceSeeder::class);
    }

    public function test_auth_register_without_referral_sets_platform_auto(): void
    {
        $response = $this->postJson('/api/courseenglish/auth/register', [
            'name' => 'Organic Student',
            'email' => 'organic@example.com',
            'phone' => '+966500000001',
            'password' => 'password123',
            'app' => 'courseenglish',
            'role' => 'lg_student',
        ]);

        $response->assertSuccessful();

        $user = User::query()->where('email', 'organic@example.com')->first();
        $this->assertNotNull($user);
        $this->assertSame(StudentSourceType::AUTO, $user->source_type);
        $this->assertSame(
            StudentSource::CODE_PLATFORM,
            StudentSource::query()->find($user->student_source_id)?->code
        );
        $this->assertSame($user->student_source_id, $user->profile?->student_source_id);
    }

    public function test_agent_create_sets_platform_agents_manual(): void
    {
        $agentUser = User::factory()->create([
            'email' => 'agent@example.com',
            'password' => Hash::make('password123'),
            'role' => 'lg_agent',
            'status' => 'active',
        ]);
        $agentUser->assignPrimaryRole('lg_agent');
        Agent::create([
            'user_id' => $agentUser->id,
            'referral_code' => 'AGENT001',
            'status' => 'active',
        ]);

        Sanctum::actingAs($agentUser, ['app:courseenglish', 'role:lg_agent']);

        $response = $this->postJson('/api/agent/new-student', [
            'name' => 'Managed Student',
            'phone' => '+966500000002',
            'password' => 'password123',
        ]);

        $response->assertSuccessful();

        $student = User::query()->where('phone', '+966500000002')->first();
        $this->assertNotNull($student);
        $this->assertSame(StudentSourceType::MANUAL, $student->source_type);
        $this->assertSame(
            StudentSource::CODE_PLATFORM_AGENTS,
            StudentSource::query()->find($student->student_source_id)?->code
        );
    }

    public function test_counsellor_sees_source_for_referral_user_after_assignment(): void
    {
        $counsellor = User::factory()->create([
            'email' => 'c@example.com',
            'password' => Hash::make('password123'),
            'role' => 'counsellor',
            'status' => 'active',
        ]);
        $counsellor->assignPrimaryRole('counsellor');

        $agentSourceId = StudentSource::query()->where('code', StudentSource::CODE_PLATFORM_AGENTS)->value('id');

        $student = User::factory()->create([
            'role' => 'lg_student',
            'status' => 'active',
            'email' => 'referred@example.com',
            'student_source_id' => $agentSourceId,
            'source_type' => StudentSourceType::AUTO,
            'referred_by_agent_id' => 1,
        ]);
        $student->assignPrimaryRole('lg_student');

        StaffStudentAssignment::create([
            'staff_user_id' => $counsellor->id,
            'student_user_id' => $student->id,
            'assigned_by' => $counsellor->id,
            'source' => 'manual',
        ]);

        Sanctum::actingAs($counsellor, ['app:courseenglish', 'role:counsellor']);

        $response = $this->getJson('/api/counselor/students?scope=my&page=1');
        $response->assertOk()
            ->assertJsonPath('data.0.id', $student->id)
            ->assertJsonPath('data.0.student_source.code', StudentSource::CODE_PLATFORM_AGENTS)
            ->assertJsonPath('data.0.source_type', StudentSourceType::AUTO);
    }
}
