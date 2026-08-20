<?php

namespace Tests\Feature;

use App\Models\CounsellorFollowup;
use App\Models\StudentSource;
use App\Models\User;
use App\Support\CounsellorFollowupEnums;
use App\Support\CounsellorFollowupStatus;
use Database\Seeders\StudentSourceSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CourseEnglishCounsellorFollowupApiTest extends TestCase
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

    public function test_counsellor_can_create_and_list_followups(): void
    {
        $this->seed(StudentSourceSeeder::class);
        $counsellor = $this->counsellorUser();
        $sourceId = StudentSource::query()->where('code', StudentSource::CODE_COUNSELLOR_CREATED)->value('id');

        Sanctum::actingAs($counsellor, ['app:courseenglish', 'role:counsellor']);

        $create = $this->postJson('/api/counselor/followups', [
            'name' => 'Abdulelah Test',
            'phone' => '+966581335122',
            'email' => 'abdulelah@example.com',
            'student_type' => CounsellorFollowupEnums::STUDENT_TYPE_SELF_FUNDED,
            'status' => CounsellorFollowupStatus::SENT_QUOTES_ASK_CHOOSE_PAY_INITIAL_FG,
            'student_source_id' => $sourceId,
            'start_date' => '2026-08-09',
            'weeks' => 12,
            'notes' => 'Initial contact',
        ]);

        $create->assertCreated()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.name', 'Abdulelah Test')
            ->assertJsonPath('data.end_date', '2026-11-01')
            ->assertJsonPath('data.status', CounsellorFollowupStatus::SENT_QUOTES_ASK_CHOOSE_PAY_INITIAL_FG);

        $list = $this->getJson('/api/counselor/followups?page=1&per_page=10');
        $list->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.name', 'Abdulelah Test');
    }

    public function test_counsellor_cannot_see_other_counsellor_followups(): void
    {
        $a = $this->counsellorUser('a@example.com');
        $b = $this->counsellorUser('b@example.com');

        CounsellorFollowup::query()->create([
            'assigned_to' => $a->id,
            'created_by' => $a->id,
            'student_type' => CounsellorFollowupEnums::STUDENT_TYPE_SELF_FUNDED,
            'status' => CounsellorFollowupStatus::SENT_QUOTES_ASK_CHOOSE_PAY_INITIAL_FG,
            'name' => 'Private Lead',
            'phone' => '123',
        ]);

        Sanctum::actingAs($b, ['app:courseenglish', 'role:counsellor']);

        $list = $this->getJson('/api/counselor/followups');
        $list->assertOk()->assertJsonPath('meta.total', 0);

        $id = CounsellorFollowup::query()->first()->id;
        $this->getJson("/api/counselor/followups/{$id}")->assertForbidden();
    }

    public function test_update_recomputes_end_date_and_records_event(): void
    {
        $counsellor = $this->counsellorUser();
        Sanctum::actingAs($counsellor, ['app:courseenglish', 'role:counsellor']);

        $created = $this->postJson('/api/counselor/followups', [
            'name' => 'Update Me',
            'start_date' => '2026-01-01',
            'weeks' => 4,
        ])->json('data');

        $id = $created['id'];

        $update = $this->putJson("/api/counselor/followups/{$id}", [
            'weeks' => 8,
            'status' => CounsellorFollowupStatus::FINISHED_OR_STOPPED,
            'school_name' => 'IH Bristol',
        ]);

        $update->assertOk()
            ->assertJsonPath('data.weeks', 8)
            ->assertJsonPath('data.end_date', '2026-02-26')
            ->assertJsonPath('data.status', CounsellorFollowupStatus::FINISHED_OR_STOPPED)
            ->assertJsonPath('data.school_name', 'IH Bristol');

        $this->assertNotEmpty($update->json('data.events'));
        $lastUpdate = $update->json('data.last_update_at');
        $this->assertNotEmpty($lastUpdate);
        $this->assertTrue(
            now()->diffInSeconds(\Carbon\Carbon::parse($lastUpdate)) < 60,
            'last_update_at should auto-bump on edit',
        );
    }

    public function test_extend_creates_new_followup_row(): void
    {
        $counsellor = $this->counsellorUser();
        Sanctum::actingAs($counsellor, ['app:courseenglish', 'role:counsellor']);

        $id = $this->postJson('/api/counselor/followups', [
            'name' => 'Extend Me',
            'status' => CounsellorFollowupStatus::ASK_WANT_TO_EXTEND,
            'school_name' => 'EP Online',
            'start_date' => '2025-04-14',
            'weeks' => 12,
        ])->json('data.id');

        $extend = $this->postJson("/api/counselor/followups/{$id}/extend", []);

        $extend->assertCreated()
            ->assertJsonPath('data.name', 'Extend Me')
            ->assertJsonPath('data.start_date', null)
            ->assertJsonPath('data.weeks', null)
            ->assertJsonPath('data.school_name', null)
            ->assertJsonPath('data.end_date', null);

        $this->assertNotSame($id, $extend->json('data.id'));
        $this->assertSame(2, CounsellorFollowup::query()->count());
        $this->assertSame(
            CounsellorFollowupStatus::COMPLETED,
            CounsellorFollowup::query()->find($id)->status
        );
        $this->assertSame(
            CounsellorFollowupStatus::SENT_QUOTES_ASK_CHOOSE_PAY_INITIAL_FG,
            $extend->json('data.status')
        );
    }

    public function test_list_sorts_by_effective_start_date(): void
    {
        $counsellor = $this->counsellorUser('sort-start@example.com');
        Sanctum::actingAs($counsellor, ['app:courseenglish', 'role:counsellor']);

        $late = $this->postJson('/api/counselor/followups', [
            'name' => 'Late Start',
            'start_date' => '2027-07-12',
            'weeks' => 4,
        ])->json('data.id');

        $early = $this->postJson('/api/counselor/followups', [
            'name' => 'Early Start',
            'start_date' => '2026-08-10',
            'weeks' => 4,
        ])->json('data.id');

        $mid = $this->postJson('/api/counselor/followups', [
            'name' => 'Mid Start',
            'start_date' => '2026-08-17',
            'weeks' => 4,
        ])->json('data.id');

        $asc = $this->getJson('/api/counselor/followups?sort_by=start_date&sort_dir=asc&per_page=50');
        $asc->assertOk();
        $ascIds = collect($asc->json('data'))->pluck('id')->all();
        $this->assertSame(
            [$early, $mid, $late],
            array_values(array_intersect($ascIds, [$early, $mid, $late])),
        );

        $desc = $this->getJson('/api/counselor/followups?sort_by=start_date&sort_dir=desc&per_page=50');
        $desc->assertOk();
        $descIds = collect($desc->json('data'))->pluck('id')->all();
        $this->assertSame(
            [$late, $mid, $early],
            array_values(array_intersect($descIds, [$early, $mid, $late])),
        );
    }

    public function test_append_note(): void
    {
        $counsellor = $this->counsellorUser();
        Sanctum::actingAs($counsellor, ['app:courseenglish', 'role:counsellor']);

        $id = $this->postJson('/api/counselor/followups', [
            'name' => 'Note Student',
            'notes' => 'First',
        ])->json('data.id');

        $note = $this->postJson("/api/counselor/followups/{$id}/notes", [
            'message' => 'Second note from WhatsApp',
        ]);

        $note->assertOk();
        $this->assertStringContainsString('Second note from WhatsApp', $note->json('data.notes'));
    }
}
