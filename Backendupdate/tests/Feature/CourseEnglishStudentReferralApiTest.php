<?php

namespace Tests\Feature;

use App\Models\ReferralAttribution;
use App\Models\ReferralCommission;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CourseEnglishStudentReferralApiTest extends TestCase
{
    use RefreshDatabase;

    private function studentUser(string $email = 'student-referrer@example.com'): User
    {
        $user = User::factory()->create([
            'email' => $email,
            'role' => 'lg_student',
            'status' => 'active',
        ]);
        $user->assignPrimaryRole('lg_student');

        return $user;
    }

    public function test_student_can_load_referral_preview_before_joining(): void
    {
        $user = $this->studentUser();
        Sanctum::actingAs($user, ['app:courseenglish']);

        $response = $this->getJson('/api/courseenglish/student/referrals');

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.joined', false)
            ->assertJsonPath('data.referral_code', null)
            ->assertJsonStructure([
                'data' => [
                    'joined',
                    'discount_percent',
                    'commission_percent',
                    'program_active',
                ],
            ]);

        $this->assertNull($user->fresh()->referral_code);
    }

    public function test_student_can_join_referral_program_and_receive_code(): void
    {
        $user = $this->studentUser();
        Sanctum::actingAs($user, ['app:courseenglish']);

        $response = $this->postJson('/api/courseenglish/student/referrals/join');

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.joined', true);

        $this->assertNotEmpty($response->json('data.referral_code'));
        $this->assertNotNull($user->fresh()->referral_joined_at);
        $this->assertSame($response->json('data.referral_code'), $user->fresh()->referral_code);
    }

    public function test_student_can_list_referral_attributions_and_commissions_after_joining(): void
    {
        $referrer = $this->studentUser('referrer@example.com');
        $referrer->forceFill(['referral_joined_at' => now(), 'referral_code' => 'STUDENT01'])->save();
        $referred = $this->studentUser('referred-friend@example.com');

        ReferralAttribution::query()->create([
            'referred_user_id' => $referred->id,
            'referrer_type' => 'student',
            'referrer_user_id' => $referrer->id,
            'referrer_agent_id' => null,
            'referral_code' => $referrer->referral_code ?: 'STUDENT01',
            'source' => 'link',
            'status' => 'qualified',
            'qualified_at' => now(),
        ]);

        ReferralCommission::query()->create([
            'referrer_type' => 'student',
            'referrer_user_id' => $referrer->id,
            'referrer_agent_id' => null,
            'referred_user_id' => $referred->id,
            'booking_type' => 'language_courses',
            'booking_id' => 1,
            'booking_reference' => 'LCB-TEST-0001',
            'booking_total' => 1000,
            'discount_given' => 50,
            'commission_percent' => 3,
            'commission_amount' => 28.5,
            'currency' => 'SAR',
            'status' => 'approved',
            'payable_at' => now(),
        ]);

        Sanctum::actingAs($referrer, ['app:courseenglish']);

        $this->getJson('/api/courseenglish/student/referrals/attributions')
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.name', $referred->name)
            ->assertJsonPath('data.0.status', 'qualified')
            ->assertJsonPath('data.0.commission_earned', 28.5);

        $this->getJson('/api/courseenglish/student/referrals/commissions')
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.booking_reference', 'LCB-TEST-0001')
            ->assertJsonPath('data.0.commission_amount', 28.5);
    }
}
