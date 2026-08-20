<?php

namespace Tests\Feature;

use App\Models\CounsellorFollowup;
use App\Models\EmailTemplate;
use App\Models\SentEmail;
use App\Models\StudentSource;
use App\Models\User;
use App\Support\CounsellorFollowupEnums;
use App\Support\CounsellorFollowupStatus;
use Database\Seeders\EmailTemplateSeeder;
use Database\Seeders\StudentSourceSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CounsellorFollowupChecklistMailTest extends TestCase
{
    use RefreshDatabase;

    private function counsellorUser(string $email = 'mail-counsellor@example.com'): User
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

    private function seedTemplateWithRecipients(): EmailTemplate
    {
        $this->seed(EmailTemplateSeeder::class);

        $template = EmailTemplate::query()->where('key', 'initial_pay_to_team')->firstOrFail();
        $template->forceFill([
            'to_emails' => ['ops@example.com'],
            'is_active' => true,
        ])->save();

        return $template;
    }

    private function createFollowupWithCoursePeriod(User $counsellor): CounsellorFollowup
    {
        $this->seed(StudentSourceSeeder::class);
        $sourceId = StudentSource::query()->where('code', StudentSource::CODE_COUNSELLOR_CREATED)->value('id');

        return CounsellorFollowup::query()->create([
            'assigned_to' => $counsellor->id,
            'created_by' => $counsellor->id,
            'student_type' => CounsellorFollowupEnums::STUDENT_TYPE_SELF_FUNDED,
            'status' => CounsellorFollowupStatus::SENT_QUOTES_ASK_CHOOSE_PAY_INITIAL_FG,
            'name' => 'Mail Student',
            'email' => 'mail-student@example.com',
            'phone' => '+966500000001',
            'student_source_id' => $sourceId,
            'school_name' => 'CES',
            'start_date' => '2026-08-17',
            'weeks' => 12,
            'linked_booking_type' => 'manual',
            'linked_booking_id' => null,
            'student_picked_quote' => 'yes',
            'confirmed_price_accommodation' => 'yes',
        ]);
    }

    public function test_send_checklist_mail_marks_initial_pay_and_stores_record(): void
    {
        Storage::fake('local');
        Mail::fake();
        $this->seedTemplateWithRecipients();

        $counsellor = $this->counsellorUser();
        $followup = $this->createFollowupWithCoursePeriod($counsellor);

        Sanctum::actingAs($counsellor, ['app:courseenglish', 'role:counsellor']);

        $file = UploadedFile::fake()->create('receipt.pdf', 120, 'application/pdf');

        $response = $this->post(
            "/api/counselor/followups/{$followup->id}/send-checklist-mail",
            [
                'field' => 'sent_initial_pay_to_team',
                'value' => 'yes',
                'attachments' => [$file],
            ],
            ['Accept' => 'application/json'],
        );

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.sent_initial_pay_to_team', 'yes')
            ->assertJsonPath('data.status', CounsellorFollowupStatus::CONFIRM_INITIAL_PAY_TO_SCHOOL);

        Mail::assertSentCount(1);

        $this->assertDatabaseHas('sent_emails', [
            'counsellor_followup_id' => $followup->id,
            'template_key' => 'initial_pay_to_team',
            'status' => SentEmail::STATUS_SENT,
            'sent_by' => $counsellor->id,
        ]);

        $sent = SentEmail::query()->where('counsellor_followup_id', $followup->id)->first();
        $this->assertNotNull($sent);
        $this->assertSame(['ops@example.com'], $sent->to_emails);
        $this->assertDatabaseCount('sent_email_attachments', 1);
        $this->assertStringContainsString('Initial', (string) $sent->subject);
    }

    public function test_initial_pay_full_pay_checkbox_sets_payment_type_full(): void
    {
        Storage::fake('local');
        Mail::fake();
        $this->seedTemplateWithRecipients();
        EmailTemplate::query()->where('key', 'initial_pay_to_team')->update([
            'subject' => '{{payment_type}} payment received — {{booking_ref}}',
            'body_html' => '<p>{{payment_type}} payment</p>',
        ]);

        $counsellor = $this->counsellorUser('mail-counsellor-fullpay@example.com');
        $followup = $this->createFollowupWithCoursePeriod($counsellor);

        Sanctum::actingAs($counsellor, ['app:courseenglish', 'role:counsellor']);

        $file = UploadedFile::fake()->create('receipt-full.pdf', 120, 'application/pdf');

        $this->post(
            "/api/counselor/followups/{$followup->id}/send-checklist-mail",
            [
                'field' => 'sent_initial_pay_to_team',
                'value' => 'yes',
                'full_pay' => '1',
                'attachments' => [$file],
            ],
            ['Accept' => 'application/json'],
        )->assertOk()
            ->assertJsonPath('data.sent_initial_pay_to_team', 'yes');

        $sent = SentEmail::query()->where('counsellor_followup_id', $followup->id)->latest('id')->first();
        $this->assertNotNull($sent);
        $this->assertStringContainsString('Full', (string) $sent->subject);
        $this->assertStringContainsString('Full', (string) $sent->body_html);
        $this->assertStringNotContainsString('{{payment_type}}', (string) $sent->subject);
    }

    public function test_send_checklist_mail_requires_attachments(): void
    {
        Mail::fake();
        $this->seedTemplateWithRecipients();

        $counsellor = $this->counsellorUser('mail-counsellor-2@example.com');
        $followup = $this->createFollowupWithCoursePeriod($counsellor);

        Sanctum::actingAs($counsellor, ['app:courseenglish', 'role:counsellor']);

        $response = $this->postJson("/api/counselor/followups/{$followup->id}/send-checklist-mail", [
            'field' => 'sent_initial_pay_to_team',
            'value' => 'yes',
        ]);

        $response->assertStatus(422);
        Mail::assertNothingSent();
        $this->assertSame(null, $followup->fresh()->sent_initial_pay_to_team);
    }

    public function test_send_checklist_mail_requires_recipients(): void
    {
        Storage::fake('local');
        Mail::fake();
        $this->seed(EmailTemplateSeeder::class);
        EmailTemplate::query()->where('key', 'initial_pay_to_team')->update([
            'to_emails' => [],
            'to_roles' => ['team'],
        ]);

        $counsellor = $this->counsellorUser('mail-counsellor-3@example.com');
        $followup = $this->createFollowupWithCoursePeriod($counsellor);

        Sanctum::actingAs($counsellor, ['app:courseenglish', 'role:counsellor']);

        $file = UploadedFile::fake()->create('receipt.pdf', 80, 'application/pdf');

        $response = $this->post(
            "/api/counselor/followups/{$followup->id}/send-checklist-mail",
            [
                'field' => 'sent_initial_pay_to_team',
                'value' => 'yes',
                'attachments' => [$file],
            ],
            ['Accept' => 'application/json'],
        );

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['to_emails']);
        Mail::assertNothingSent();
    }

    public function test_send_checklist_mail_requires_course_period(): void
    {
        Storage::fake('local');
        Mail::fake();
        $this->seedTemplateWithRecipients();
        $this->seed(StudentSourceSeeder::class);

        $counsellor = $this->counsellorUser('mail-counsellor-4@example.com');
        $sourceId = StudentSource::query()->where('code', StudentSource::CODE_COUNSELLOR_CREATED)->value('id');

        $followup = CounsellorFollowup::query()->create([
            'assigned_to' => $counsellor->id,
            'created_by' => $counsellor->id,
            'student_type' => CounsellorFollowupEnums::STUDENT_TYPE_SELF_FUNDED,
            'status' => CounsellorFollowupStatus::SENT_QUOTES_ASK_CHOOSE_PAY_INITIAL_FG,
            'name' => 'No Course',
            'student_source_id' => $sourceId,
            'linked_booking_type' => null,
            'linked_booking_id' => null,
        ]);

        Sanctum::actingAs($counsellor, ['app:courseenglish', 'role:counsellor']);

        $file = UploadedFile::fake()->create('receipt.pdf', 80, 'application/pdf');

        $response = $this->post(
            "/api/counselor/followups/{$followup->id}/send-checklist-mail",
            [
                'field' => 'sent_initial_pay_to_team',
                'value' => 'yes',
                'attachments' => [$file],
            ],
            ['Accept' => 'application/json'],
        );

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['sent_initial_pay_to_team']);
        Mail::assertNothingSent();
    }

    public function test_cannot_set_initial_pay_yes_via_regular_update(): void
    {
        $this->seedTemplateWithRecipients();
        $counsellor = $this->counsellorUser('mail-counsellor-5@example.com');
        $followup = $this->createFollowupWithCoursePeriod($counsellor);

        Sanctum::actingAs($counsellor, ['app:courseenglish', 'role:counsellor']);

        $this->putJson("/api/counselor/followups/{$followup->id}", [
            'sent_initial_pay_to_team' => 'yes',
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['sent_initial_pay_to_team']);
    }

    public function test_send_confirm_initial_pay_to_school_reminder_does_not_set_yes(): void
    {
        Storage::fake('local');
        Mail::fake();
        $this->seed(EmailTemplateSeeder::class);
        EmailTemplate::query()->where('key', 'confirm_initial_pay_to_school')->update([
            'to_emails' => ['ops@example.com'],
        ]);

        $counsellor = $this->counsellorUser('mail-counsellor-6@example.com');
        $followup = $this->createFollowupWithCoursePeriod($counsellor);
        $followup->forceFill([
            'student_picked_quote' => 'yes',
            'confirmed_price_accommodation' => 'yes',
            'sent_initial_pay_to_team' => 'yes',
            'status' => CounsellorFollowupStatus::CONFIRM_INITIAL_PAY_TO_SCHOOL,
        ])->save();

        Sanctum::actingAs($counsellor, ['app:courseenglish', 'role:counsellor']);

        $response = $this->post(
            "/api/counselor/followups/{$followup->id}/send-checklist-mail",
            [
                'field' => 'confirm_initial_pay_to_school',
                'value' => 'yes',
            ],
            ['Accept' => 'application/json'],
        );

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.confirm_initial_pay_to_school', null)
            ->assertJsonPath('data.status', CounsellorFollowupStatus::CONFIRM_INITIAL_PAY_TO_SCHOOL);

        Mail::assertSentCount(1);
        $this->assertDatabaseHas('sent_emails', [
            'counsellor_followup_id' => $followup->id,
            'template_key' => 'confirm_initial_pay_to_school',
            'status' => SentEmail::STATUS_SENT,
        ]);
    }

    public function test_can_set_confirm_initial_pay_to_school_yes_via_regular_update(): void
    {
        Mail::fake();
        $counsellor = $this->counsellorUser('mail-counsellor-7@example.com');
        $followup = $this->createFollowupWithCoursePeriod($counsellor);
        $followup->forceFill([
            'student_picked_quote' => 'yes',
            'confirmed_price_accommodation' => 'yes',
            'sent_initial_pay_to_team' => 'yes',
            'status' => CounsellorFollowupStatus::CONFIRM_INITIAL_PAY_TO_SCHOOL,
        ])->save();

        Sanctum::actingAs($counsellor, ['app:courseenglish', 'role:counsellor']);

        $this->putJson("/api/counselor/followups/{$followup->id}", [
            'confirm_initial_pay_to_school' => 'yes',
        ])->assertOk()
            ->assertJsonPath('data.confirm_initial_pay_to_school', 'yes')
            ->assertJsonPath('data.status', CounsellorFollowupStatus::ASK_TEAM_CONFIRMATION_OR_VISA);

        Mail::assertNothingSent();
    }

    public function test_send_confirmation_visa_reminder_does_not_set_yes(): void
    {
        Storage::fake('local');
        Mail::fake();
        $this->seed(EmailTemplateSeeder::class);

        $counsellor = $this->counsellorUser('mail-counsellor-8@example.com');
        $followup = $this->createFollowupWithCoursePeriod($counsellor);
        $followup->forceFill([
            'student_picked_quote' => 'yes',
            'confirmed_price_accommodation' => 'yes',
            'sent_initial_pay_to_team' => 'yes',
            'confirm_initial_pay_to_school' => 'yes',
            'email' => 'student-visa@example.com',
            'status' => CounsellorFollowupStatus::ASK_TEAM_CONFIRMATION_OR_VISA,
        ])->save();

        Sanctum::actingAs($counsellor, ['app:courseenglish', 'role:counsellor']);

        $response = $this->post(
            "/api/counselor/followups/{$followup->id}/send-checklist-mail",
            [
                'field' => 'sent_confirmation_visa_to_student',
                'value' => 'yes',
            ],
            ['Accept' => 'application/json'],
        );

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.sent_confirmation_visa_to_student', null)
            ->assertJsonPath('data.status', CounsellorFollowupStatus::ASK_TEAM_CONFIRMATION_OR_VISA);

        Mail::assertSentCount(1);
        $this->assertDatabaseHas('sent_emails', [
            'counsellor_followup_id' => $followup->id,
            'template_key' => 'confirmation_visa_to_student',
            'status' => SentEmail::STATUS_SENT,
        ]);
    }

    public function test_can_set_confirmation_visa_yes_via_regular_update(): void
    {
        Mail::fake();
        $counsellor = $this->counsellorUser('mail-counsellor-9@example.com');
        $followup = $this->createFollowupWithCoursePeriod($counsellor);
        $followup->forceFill([
            'student_picked_quote' => 'yes',
            'confirmed_price_accommodation' => 'yes',
            'sent_initial_pay_to_team' => 'yes',
            'confirm_initial_pay_to_school' => 'yes',
            'status' => CounsellorFollowupStatus::ASK_TEAM_CONFIRMATION_OR_VISA,
        ])->save();

        Sanctum::actingAs($counsellor, ['app:courseenglish', 'role:counsellor']);

        $this->putJson("/api/counselor/followups/{$followup->id}", [
            'sent_confirmation_visa_to_student' => 'yes',
        ])->assertOk()
            ->assertJsonPath('data.sent_confirmation_visa_to_student', 'yes')
            ->assertJsonPath('data.status', CounsellorFollowupStatus::ASK_GOT_VISA);

        Mail::assertNothingSent();
    }

    public function test_send_visa_to_team_requires_attachment_and_does_not_set_yes(): void
    {
        Storage::fake('local');
        Mail::fake();
        $this->seed(EmailTemplateSeeder::class);
        EmailTemplate::query()->where('key', 'send_visa_to_team')->update([
            'to_emails' => ['ops@example.com'],
        ]);

        $counsellor = $this->counsellorUser('mail-counsellor-10@example.com');
        $followup = $this->createFollowupWithCoursePeriod($counsellor);
        $followup->forceFill([
            'student_picked_quote' => 'yes',
            'confirmed_price_accommodation' => 'yes',
            'sent_initial_pay_to_team' => 'yes',
            'confirm_initial_pay_to_school' => 'yes',
            'sent_confirmation_visa_to_student' => 'yes',
            'status' => CounsellorFollowupStatus::ASK_GOT_VISA,
        ])->save();

        Sanctum::actingAs($counsellor, ['app:courseenglish', 'role:counsellor']);

        $this->post(
            "/api/counselor/followups/{$followup->id}/send-checklist-mail",
            [
                'field' => 'sent_visa_to_school',
                'value' => 'yes',
                'mail_action' => 'send_visa',
            ],
            ['Accept' => 'application/json'],
        )->assertStatus(422)
            ->assertJsonValidationErrors(['attachments']);

        $file = UploadedFile::fake()->create('visa.pdf', 100, 'application/pdf');
        $this->post(
            "/api/counselor/followups/{$followup->id}/send-checklist-mail",
            [
                'field' => 'sent_visa_to_school',
                'value' => 'yes',
                'mail_action' => 'send_visa',
                'attachments' => [$file],
            ],
            ['Accept' => 'application/json'],
        )->assertOk()
            ->assertJsonPath('data.sent_visa_to_school', null)
            ->assertJsonPath('data.status', CounsellorFollowupStatus::ASK_GOT_VISA);

        Mail::assertSentCount(1);
        $this->assertDatabaseHas('sent_emails', [
            'counsellor_followup_id' => $followup->id,
            'template_key' => 'send_visa_to_team',
            'status' => SentEmail::STATUS_SENT,
        ]);
    }

    public function test_visa_school_reminder_does_not_set_yes(): void
    {
        Storage::fake('local');
        Mail::fake();
        $this->seed(EmailTemplateSeeder::class);
        EmailTemplate::query()->where('key', 'confirm_visa_sent_to_school')->update([
            'to_emails' => ['ops@example.com'],
        ]);

        $counsellor = $this->counsellorUser('mail-counsellor-11@example.com');
        $followup = $this->createFollowupWithCoursePeriod($counsellor);
        $followup->forceFill([
            'student_picked_quote' => 'yes',
            'confirmed_price_accommodation' => 'yes',
            'sent_initial_pay_to_team' => 'yes',
            'confirm_initial_pay_to_school' => 'yes',
            'sent_confirmation_visa_to_student' => 'yes',
            'status' => CounsellorFollowupStatus::ASK_GOT_VISA,
        ])->save();

        Sanctum::actingAs($counsellor, ['app:courseenglish', 'role:counsellor']);

        $this->post(
            "/api/counselor/followups/{$followup->id}/send-checklist-mail",
            [
                'field' => 'sent_visa_to_school',
                'value' => 'yes',
                'mail_action' => 'reminder',
            ],
            ['Accept' => 'application/json'],
        )->assertOk()
            ->assertJsonPath('data.sent_visa_to_school', null)
            ->assertJsonPath('data.status', CounsellorFollowupStatus::ASK_GOT_VISA);

        Mail::assertSentCount(1);
        $this->assertDatabaseHas('sent_emails', [
            'counsellor_followup_id' => $followup->id,
            'template_key' => 'confirm_visa_sent_to_school',
            'status' => SentEmail::STATUS_SENT,
        ]);
    }

    public function test_send_flight_details_mail_does_not_set_yes(): void
    {
        Storage::fake('local');
        Mail::fake();
        $this->seed(EmailTemplateSeeder::class);
        EmailTemplate::query()->where('key', 'send_flight_details_to_school')->update([
            'to_emails' => ['ops@example.com'],
        ]);

        $counsellor = $this->counsellorUser('mail-counsellor-12@example.com');
        $followup = $this->createFollowupWithCoursePeriod($counsellor);
        $followup->forceFill([
            'sent_initial_pay_to_team' => 'yes',
            'confirm_initial_pay_to_school' => 'yes',
            'sent_confirmation_visa_to_student' => 'yes',
            'sent_visa_to_school' => 'yes',
            'sent_full_pay_to_team' => 'yes',
            'status' => CounsellorFollowupStatus::ASK_STUDENT_FLIGHT_DETAILS,
        ])->save();

        Sanctum::actingAs($counsellor, ['app:courseenglish', 'role:counsellor']);
        $file = UploadedFile::fake()->create('flights.pdf', 40, 'application/pdf');

        $this->post(
            "/api/counselor/followups/{$followup->id}/send-checklist-mail",
            [
                'field' => 'sent_flight_details_to_school',
                'value' => 'yes',
                'mail_action' => 'send_to_school',
                'attachments' => [$file],
            ],
            ['Accept' => 'application/json'],
        )->assertOk()
            ->assertJsonPath('data.sent_flight_details_to_school', null);

        $this->assertDatabaseHas('sent_emails', [
            'counsellor_followup_id' => $followup->id,
            'template_key' => 'send_flight_details_to_school',
            'status' => SentEmail::STATUS_SENT,
        ]);
    }

    public function test_request_final_accommodation_mail_does_not_set_yes(): void
    {
        Storage::fake('local');
        Mail::fake();
        $this->seed(EmailTemplateSeeder::class);
        EmailTemplate::query()->where('key', 'request_final_accommodation_from_team')->update([
            'to_emails' => ['ops@example.com'],
        ]);

        $counsellor = $this->counsellorUser('mail-counsellor-13@example.com');
        $followup = $this->createFollowupWithCoursePeriod($counsellor);
        $followup->forceFill([
            'sent_initial_pay_to_team' => 'yes',
            'confirm_initial_pay_to_school' => 'yes',
            'sent_confirmation_visa_to_student' => 'yes',
            'sent_visa_to_school' => 'yes',
            'sent_full_pay_to_team' => 'yes',
            'sent_flight_details_to_school' => 'yes',
            'confirm_full_pay_to_school' => 'yes',
            'status' => CounsellorFollowupStatus::REQUEST_FINAL_ACCOMMODATION,
        ])->save();

        Sanctum::actingAs($counsellor, ['app:courseenglish', 'role:counsellor']);

        $this->post(
            "/api/counselor/followups/{$followup->id}/send-checklist-mail",
            [
                'field' => 'sent_final_accommodation_to_student',
                'value' => 'yes',
                'mail_action' => 'request_from_team',
            ],
            ['Accept' => 'application/json'],
        )->assertOk()
            ->assertJsonPath('data.sent_final_accommodation_to_student', null);

        $this->assertDatabaseHas('sent_emails', [
            'counsellor_followup_id' => $followup->id,
            'template_key' => 'request_final_accommodation_from_team',
            'status' => SentEmail::STATUS_SENT,
        ]);
    }

    public function test_sponsored_pipeline_places_flight_and_accommodation_after_final_fg(): void
    {
        $counsellor = $this->counsellorUser('mail-counsellor-sponsored@example.com');
        $followup = $this->createFollowupWithCoursePeriod($counsellor);
        $followup->forceFill([
            'student_type' => CounsellorFollowupEnums::STUDENT_TYPE_SPONSORED,
            'sent_initial_pay_to_team' => 'yes',
            'confirm_initial_pay_to_school' => 'yes',
            'sent_confirmation_visa_to_student' => 'yes',
            'sent_visa_to_school' => 'yes',
            'status' => CounsellorFollowupStatus::ARRANGE_PICKUP,
        ])->save();

        Sanctum::actingAs($counsellor, ['app:courseenglish', 'role:counsellor']);

        $this->putJson("/api/counselor/followups/{$followup->id}", [
            'sent_full_pay_to_team' => 'yes',
        ])->assertUnprocessable();

        $this->putJson("/api/counselor/followups/{$followup->id}", [
            'pickup_followup_2_days_before' => 'yes',
        ])->assertOk()
            ->assertJsonPath('data.status', CounsellorFollowupStatus::ASK_FULL_PAY_OR_FINAL_FG)
            ->assertJsonPath('data.status_label', 'Ask for Final FG');

        $this->putJson("/api/counselor/followups/{$followup->id}", [
            'sent_full_pay_to_team' => 'yes',
        ])->assertOk()
            ->assertJsonPath('data.status', CounsellorFollowupStatus::ASK_STUDENT_FLIGHT_DETAILS)
            ->assertJsonPath('data.status_label', 'Ask Student for Flight Details');

        $this->putJson("/api/counselor/followups/{$followup->id}", [
            'sent_flight_details_to_school' => 'yes',
        ])->assertOk()
            ->assertJsonPath('data.status', CounsellorFollowupStatus::CONFIRM_FULL_PAY_TO_SCHOOL)
            ->assertJsonPath('data.status_label', 'Confirm Final FG paid to school?');

        $this->putJson("/api/counselor/followups/{$followup->id}", [
            'confirm_full_pay_to_school' => 'yes',
        ])->assertOk()
            ->assertJsonPath('data.status', CounsellorFollowupStatus::REQUEST_FINAL_ACCOMMODATION)
            ->assertJsonPath('data.status_label', 'Request FINAL Accommodation details From Team');

        $this->putJson("/api/counselor/followups/{$followup->id}", [
            'sent_final_accommodation_to_student' => 'yes',
        ])->assertOk()
            ->assertJsonPath('data.status', CounsellorFollowupStatus::ASK_STUDENT_STARTED);

        $metaFields = collect(
            $this->getJson("/api/counselor/followups/{$followup->id}")->json('data.meta.checklist')
        )->pluck('field')->all();

        $this->assertSame(CounsellorFollowupEnums::CHECKLIST_FIELDS_SPONSORED, $metaFields);
    }
}
