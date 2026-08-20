<?php

namespace App\Services\Staff;

use App\Mail\FollowupTemplateMail;
use App\Models\CounsellorFollowup;
use App\Models\EmailTemplate;
use App\Models\SentEmail;
use App\Models\SentEmailAttachment;
use App\Models\User;
use App\Support\CounsellorFollowupEnums;
use App\Support\MailConfigResolver;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class FollowupTemplateMailService
{
    public const FIELD_INITIAL_PAY_TO_TEAM = 'sent_initial_pay_to_team';

    public const FIELD_CONFIRMED_PRICE_ACCOMMODATION = 'confirmed_price_accommodation';

    public const FIELD_CONFIRM_INITIAL_PAY_TO_SCHOOL = 'confirm_initial_pay_to_school';

    public const FIELD_CONFIRMATION_VISA_TO_STUDENT = 'sent_confirmation_visa_to_student';

    public const FIELD_VISA_TO_SCHOOL = 'sent_visa_to_school';

    public const FIELD_FLIGHT_DETAILS_TO_SCHOOL = 'sent_flight_details_to_school';

    public const FIELD_FINAL_ACCOMMODATION_TO_STUDENT = 'sent_final_accommodation_to_student';

    public const MAIL_ACTION_DEFAULT = 'default';

    public const MAIL_ACTION_SEND_VISA = 'send_visa';

    public const MAIL_ACTION_ATTACH = 'attach';

    public const MAIL_ACTION_REMINDER = 'reminder';

    public const MAIL_ACTION_SEND_TO_SCHOOL = 'send_to_school';

    public const MAIL_ACTION_REQUEST_FROM_TEAM = 'request_from_team';

    /** @var list<string> */
    public const MAILABLE_CHECKLIST_FIELDS = [
        self::FIELD_CONFIRMED_PRICE_ACCOMMODATION,
        self::FIELD_INITIAL_PAY_TO_TEAM,
        self::FIELD_CONFIRM_INITIAL_PAY_TO_SCHOOL,
        self::FIELD_CONFIRMATION_VISA_TO_STUDENT,
        self::FIELD_VISA_TO_SCHOOL,
        self::FIELD_FLIGHT_DETAILS_TO_SCHOOL,
        self::FIELD_FINAL_ACCOMMODATION_TO_STUDENT,
    ];

    /** Emails never mark Yes — Yes is set via normal checklist update. */
    public const REMINDER_ONLY_FIELDS = [
        self::FIELD_CONFIRMED_PRICE_ACCOMMODATION,
        self::FIELD_CONFIRM_INITIAL_PAY_TO_SCHOOL,
        self::FIELD_CONFIRMATION_VISA_TO_STUDENT,
        self::FIELD_VISA_TO_SCHOOL,
        self::FIELD_FLIGHT_DETAILS_TO_SCHOOL,
        self::FIELD_FINAL_ACCOMMODATION_TO_STUDENT,
    ];

    /** @var list<string> */
    public const MAIL_ACTIONS = [
        self::MAIL_ACTION_DEFAULT,
        self::MAIL_ACTION_SEND_VISA,
        self::MAIL_ACTION_ATTACH,
        self::MAIL_ACTION_REMINDER,
        self::MAIL_ACTION_SEND_TO_SCHOOL,
        self::MAIL_ACTION_REQUEST_FROM_TEAM,
    ];

    public function __construct(
        private readonly CounsellorFollowupService $followupService,
    ) {}

    public function templateKeyForField(
        CounsellorFollowup $followup,
        string $field,
        string $mailAction = self::MAIL_ACTION_DEFAULT,
    ): string {
        $sponsored = $followup->student_type === CounsellorFollowupEnums::STUDENT_TYPE_SPONSORED;

        return match ($field) {
            self::FIELD_CONFIRMED_PRICE_ACCOMMODATION => 'confirm_price_accommodation',
            self::FIELD_INITIAL_PAY_TO_TEAM => $sponsored
                ? 'initial_fg_to_team'
                : 'initial_pay_to_team',
            self::FIELD_CONFIRM_INITIAL_PAY_TO_SCHOOL => $sponsored
                ? 'confirm_initial_fg_to_school'
                : 'confirm_initial_pay_to_school',
            self::FIELD_CONFIRMATION_VISA_TO_STUDENT => 'confirmation_visa_to_student',
            self::FIELD_VISA_TO_SCHOOL => match ($mailAction) {
                self::MAIL_ACTION_SEND_VISA => 'send_visa_to_team',
                self::MAIL_ACTION_REMINDER => 'confirm_visa_sent_to_school',
                default => throw ValidationException::withMessages([
                    'mail_action' => ['Choose send visa or reminder for this checklist step.'],
                ]),
            },
            self::FIELD_FLIGHT_DETAILS_TO_SCHOOL => 'send_flight_details_to_school',
            self::FIELD_FINAL_ACCOMMODATION_TO_STUDENT => 'request_final_accommodation_from_team',
            default => throw ValidationException::withMessages([
                'field' => ['This checklist step does not support sending mail.'],
            ]),
        };
    }

    /** @deprecated Use templateKeyForField */
    public function templateKeyForInitialPay(CounsellorFollowup $followup): string
    {
        return $this->templateKeyForField($followup, self::FIELD_INITIAL_PAY_TO_TEAM);
    }

    /**
     * @param  list<UploadedFile>  $uploads
     */
    public function sendInitialPayChecklistMail(
        CounsellorFollowup $followup,
        User $actor,
        array $uploads,
    ): CounsellorFollowup {
        return $this->sendChecklistYesMail(
            $followup,
            $actor,
            self::FIELD_INITIAL_PAY_TO_TEAM,
            $uploads,
            requireUploads: true,
        );
    }

    /**
     * @param  list<UploadedFile>  $uploads
     */
    public function sendChecklistYesMail(
        CounsellorFollowup $followup,
        User $actor,
        string $field,
        array $uploads = [],
        bool $requireUploads = false,
        bool $markYes = true,
        string $mailAction = self::MAIL_ACTION_DEFAULT,
        bool $fullPay = false,
        array $attachmentItems = [],
    ): CounsellorFollowup {
        if (! in_array($field, self::MAILABLE_CHECKLIST_FIELDS, true)) {
            throw ValidationException::withMessages([
                'field' => ['This checklist step does not support sending mail.'],
            ]);
        }

        if ($requireUploads && $uploads === []) {
            throw ValidationException::withMessages([
                'attachments' => ['Attach at least one file before sending.'],
            ]);
        }

        // Ensure prior checklist steps unlock this field (even when only reminding).
        $this->followupService->assertChecklistGating($followup, [
            $field => CounsellorFollowupEnums::TRI_YES,
        ]);

        $templateKey = $this->templateKeyForField($followup, $field, $mailAction);
        $template = EmailTemplate::query()
            ->with('attachments')
            ->where('key', $templateKey)
            ->where('is_active', true)
            ->first();

        if (! $template) {
            throw ValidationException::withMessages([
                'template' => ['Email template "'.$templateKey.'" is missing or inactive.'],
            ]);
        }

        $recipients = $this->resolveRecipients($template, $followup, $actor);
        if ($recipients['to'] === []) {
            throw ValidationException::withMessages([
                'to_emails' => ['No recipients configured for this template. Add To emails in Admin → Emails.'],
            ]);
        }

        $placeholders = $this->buildPlaceholders(
            $followup,
            fullPay: $fullPay,
            attachmentItems: $attachmentItems,
        );
        $subject = $this->renderPlaceholders((string) $template->subject, $placeholders);
        $bodyHtml = $this->renderPlaceholders((string) ($template->body_html ?? ''), $placeholders);

        $fromEmail = $template->from_email ?: config('mail.from.address');
        $fromName = $template->from_name ?: config('mail.from.name');

        $linked = $this->followupService->resolveLinkedBooking($followup);
        $bookingType = $linked[1] ?? ($followup->linked_booking_type === 'manual' ? 'manual' : null);
        $bookingId = $linked ? (int) $linked[0]->id : null;

        $disk = 'local';
        $storedUploads = [];
        $attachPayload = [];

        foreach ($uploads as $file) {
            if (! $file instanceof UploadedFile) {
                continue;
            }
            $path = $file->store('sent-email-attachments/'.$followup->id, $disk);
            $storedUploads[] = [
                'original_name' => $file->getClientOriginalName(),
                'disk' => $disk,
                'path' => $path,
                'mime' => $file->getClientMimeType(),
                'size' => (int) $file->getSize(),
                'source' => SentEmail::SOURCE_UPLOAD,
            ];
            $attachPayload[] = [
                'path' => Storage::disk($disk)->path($path),
                'name' => $file->getClientOriginalName(),
                'mime' => $file->getClientMimeType(),
            ];
        }

        foreach ($template->attachments as $templateAttachment) {
            $abs = Storage::disk($templateAttachment->disk ?: 'local')->path($templateAttachment->path);
            if (! is_file($abs)) {
                continue;
            }
            $storedUploads[] = [
                'original_name' => $templateAttachment->original_name,
                'disk' => $templateAttachment->disk ?: 'local',
                'path' => $templateAttachment->path,
                'mime' => $templateAttachment->mime,
                'size' => (int) $templateAttachment->size,
                'source' => SentEmail::SOURCE_TEMPLATE,
            ];
            $attachPayload[] = [
                'path' => $abs,
                'name' => $templateAttachment->original_name,
                'mime' => $templateAttachment->mime,
            ];
        }

        if ($requireUploads && collect($storedUploads)->where('source', SentEmail::SOURCE_UPLOAD)->isEmpty()) {
            throw ValidationException::withMessages([
                'attachments' => ['Attach at least one file before sending.'],
            ]);
        }

        MailConfigResolver::applyFromSettings();

        $sentEmail = SentEmail::query()->create([
            'email_template_id' => $template->id,
            'template_key' => $templateKey,
            'counsellor_followup_id' => $followup->id,
            'student_user_id' => $followup->student_user_id,
            'booking_type' => $bookingType,
            'booking_id' => $bookingId,
            'sent_by' => $actor->id,
            'from_name' => $fromName,
            'from_email' => $fromEmail,
            'to_emails' => $recipients['to'],
            'cc_emails' => $recipients['cc'],
            'bcc_emails' => $recipients['bcc'],
            'subject' => $subject,
            'body_html' => $bodyHtml,
            'status' => SentEmail::STATUS_FAILED,
            'error_message' => null,
            'sent_at' => null,
        ]);

        foreach ($storedUploads as $row) {
            if ($row['source'] === SentEmail::SOURCE_TEMPLATE) {
                $copyPath = 'sent-email-attachments/'.$followup->id.'/template-'.basename($row['path']);
                try {
                    if (Storage::disk($row['disk'])->exists($row['path'])) {
                        Storage::disk($disk)->put($copyPath, Storage::disk($row['disk'])->get($row['path']));
                        $row['disk'] = $disk;
                        $row['path'] = $copyPath;
                    }
                } catch (\Throwable) {
                    // Keep metadata even if copy fails.
                }
            }

            SentEmailAttachment::query()->create([
                'sent_email_id' => $sentEmail->id,
                'original_name' => $row['original_name'],
                'disk' => $row['disk'],
                'path' => $row['path'],
                'mime' => $row['mime'],
                'size' => $row['size'],
                'source' => $row['source'],
            ]);
        }

        try {
            $mailable = new FollowupTemplateMail(
                emailSubject: $subject,
                htmlBody: $bodyHtml !== '' ? $bodyHtml : '<p></p>',
                fromEmail: is_string($fromEmail) ? $fromEmail : null,
                fromName: is_string($fromName) ? $fromName : null,
                attachmentFiles: $attachPayload,
            );

            $pending = Mail::to($recipients['to']);
            if ($recipients['cc'] !== []) {
                $pending->cc($recipients['cc']);
            }
            if ($recipients['bcc'] !== []) {
                $pending->bcc($recipients['bcc']);
            }
            $pending->send($mailable);

            $sentEmail->forceFill([
                'status' => SentEmail::STATUS_SENT,
                'sent_at' => now(),
                'error_message' => null,
            ])->save();
        } catch (\Throwable $e) {
            $sentEmail->forceFill([
                'status' => SentEmail::STATUS_FAILED,
                'error_message' => $e->getMessage(),
            ])->save();

            throw ValidationException::withMessages([
                'mail' => ['Failed to send email: '.$e->getMessage()],
            ]);
        }

        if (! $markYes) {
            return $followup->fresh([
                'studentSource',
                'assignee',
                'student',
            ]) ?? $followup;
        }

        return $this->followupService->update($followup, $actor, [
            $field => CounsellorFollowupEnums::TRI_YES,
        ]);
    }

    /**
     * @return array{to: list<string>, cc: list<string>, bcc: list<string>}
     */
    public function resolveRecipients(EmailTemplate $template, CounsellorFollowup $followup, User $actor): array
    {
        $to = $this->normalizeEmails($template->to_emails ?? []);
        $cc = $this->normalizeEmails($template->cc_emails ?? []);
        $bcc = $this->normalizeEmails($template->bcc_emails ?? []);
        $roles = is_array($template->to_roles) ? $template->to_roles : [];

        if (in_array(EmailTemplate::ROLE_STUDENT, $roles, true)) {
            $studentEmail = $followup->student?->email ?: $followup->email;
            if (is_string($studentEmail) && filter_var($studentEmail, FILTER_VALIDATE_EMAIL)) {
                $to[] = strtolower(trim($studentEmail));
            }
        }

        if (in_array(EmailTemplate::ROLE_COUNSELLOR, $roles, true)) {
            $counsellorEmail = $actor->email ?: $followup->assignee?->email;
            if (is_string($counsellorEmail) && filter_var($counsellorEmail, FILTER_VALIDATE_EMAIL)) {
                $to[] = strtolower(trim($counsellorEmail));
            }
        }

        $to = array_values(array_unique($to));
        $cc = array_values(array_unique(array_diff($cc, $to)));
        $bcc = array_values(array_unique(array_diff($bcc, $to, $cc)));

        return ['to' => $to, 'cc' => $cc, 'bcc' => $bcc];
    }

    /**
     * @return array<string, string>
     */
    public function buildPlaceholders(
        CounsellorFollowup $followup,
        bool $fullPay = false,
        array $attachmentItems = [],
    ): array {
        $followup->loadMissing(['student']);

        $bookingRef = '';
        $schoolName = (string) ($followup->school_name ?? '');
        $startDate = $followup->start_date?->format('Y-m-d') ?? '';
        $weeks = $followup->weeks !== null ? (string) $followup->weeks : '';
        $amount = '';

        $linked = $this->followupService->resolveLinkedBooking($followup);
        if ($linked) {
            [$booking] = $linked;
            $bookingRef = (string) ($booking->reference_no ?? '');
            if ($schoolName === '' && isset($booking->school_name)) {
                $schoolName = (string) $booking->school_name;
            }
            if ($startDate === '' && ! empty($booking->start_date)) {
                $startDate = (string) (is_string($booking->start_date)
                    ? $booking->start_date
                    : $booking->start_date->format('Y-m-d'));
            }
            if ($weeks === '' && isset($booking->weeks) && $booking->weeks !== null) {
                $weeks = (string) $booking->weeks;
            }
            foreach (['total_amount', 'grand_total', 'amount_paid', 'amount'] as $amountKey) {
                if (isset($booking->{$amountKey}) && $booking->{$amountKey} !== null && $booking->{$amountKey} !== '') {
                    $amount = (string) $booking->{$amountKey};
                    break;
                }
            }
        }

        $studentName = (string) ($followup->name ?: $followup->student?->name ?: '');

        $itemLabels = [
            'quote' => 'Quote',
            'id' => 'ID',
            'optional' => 'Optional',
        ];
        $selectedLabels = [];
        foreach ($attachmentItems as $item) {
            $key = strtolower(trim((string) $item));
            if (isset($itemLabels[$key])) {
                $selectedLabels[] = $itemLabels[$key];
            }
        }
        $selectedLabels = array_values(array_unique($selectedLabels));

        return [
            'student_name' => $studentName,
            'booking_ref' => $bookingRef,
            'school_name' => $schoolName,
            'start_date' => $startDate,
            'weeks' => $weeks,
            'amount' => $amount,
            'payment_type' => $this->paymentTypeLabel($followup, $fullPay),
            'attachment_items' => $selectedLabels !== [] ? implode(', ', $selectedLabels) : '',
        ];
    }

    /**
     * @param  array<string, string>  $placeholders
     */
    public function renderPlaceholders(string $text, array $placeholders): string
    {
        $replacements = [];
        foreach ($placeholders as $key => $value) {
            $replacements['{{'.$key.'}}'] = $value;
        }

        return strtr($text, $replacements);
    }

    private function paymentTypeLabel(CounsellorFollowup $followup, bool $fullPay): string
    {
        $sponsored = $followup->student_type === CounsellorFollowupEnums::STUDENT_TYPE_SPONSORED;

        if ($sponsored) {
            return $fullPay ? 'Full FG' : 'Initial FG';
        }

        return $fullPay ? 'Full' : 'Initial';
    }

    /**
     * @param  mixed  $emails
     * @return list<string>
     */
    private function normalizeEmails(mixed $emails): array
    {
        if (is_string($emails)) {
            $emails = preg_split('/[\s,;]+/', $emails) ?: [];
        }
        if (! is_array($emails)) {
            return [];
        }

        $out = [];
        foreach ($emails as $email) {
            $email = strtolower(trim((string) $email));
            if ($email !== '' && filter_var($email, FILTER_VALIDATE_EMAIL)) {
                $out[] = $email;
            }
        }

        return array_values(array_unique($out));
    }
}
