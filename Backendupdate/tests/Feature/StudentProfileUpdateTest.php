<?php

namespace Tests\Feature;

use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class StudentProfileUpdateTest extends TestCase
{
    use RefreshDatabase;

    public function test_student_can_update_profile(): void
    {
        Role::query()->firstOrCreate(['slug' => 'lg_student'], ['name' => 'Student', 'guard_name' => 'web']);

        $user = User::factory()->create([
            'role' => 'lg_student',
            'status' => 'active',
            'name' => 'Old Name',
            'email' => 'profilestudent@example.com',
            'phone' => '+966511111111',
        ]);
        $user->assignPrimaryRole('lg_student');

        Sanctum::actingAs($user, ['app:courseenglish', 'role:lg_student']);

        $response = $this->postJson('/api/courseenglish/student/profile', [
            'name' => 'New Name',
            'email' => 'profilestudent@example.com',
            'phone' => '+966522222222',
            'birth_date' => '1999-01-01',
            'gender' => 'female',
            'country' => 'Saudi Arabia',
            'nationality' => 'Saudi Arabia',
            'city' => 'Jeddah',
            'address' => 'Street 1',
            'postal_code' => '21577',
            'national_id' => 'ID123',
            'alt_phone' => '',
            'password' => '',
            'password_confirmation' => '',
        ]);

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.name', 'New Name')
            ->assertJsonPath('data.phone', '+966522222222')
            ->assertJsonPath('data.birth_date', '1999-01-01')
            ->assertJsonPath('data.gender', 'female');
    }
}
