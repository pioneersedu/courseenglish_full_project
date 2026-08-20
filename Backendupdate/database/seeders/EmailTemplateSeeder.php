<?php

namespace Database\Seeders;

use App\Models\EmailTemplate;
use Illuminate\Database\Seeder;

class EmailTemplateSeeder extends Seeder
{
    public function run(): void
    {
        $templates = [
            [
                'key' => 'confirm_price_accommodation',
                'name' => 'Confirm Price & Accommodation & Get Invoices',
                'description' => 'Send quote/ID/optional files to the team, or remind them to confirm price, accommodation & invoices. Use {{attachment_items}}.',
                'subject' => 'Price, accommodation & invoices — {{booking_ref}}',
                'body_html' => $this->starterBody(
                    'Confirm price, accommodation & get invoices',
                    'Please review the attached documents ({{attachment_items}}) and confirm price, accommodation, and invoices for <strong>{{booking_ref}}</strong> at <strong>{{school_name}}</strong>.'
                ),
                'to_roles' => [EmailTemplate::ROLE_TEAM],
                'sort_order' => 8,
            ],
            [
                'key' => 'initial_pay_to_team',
                'name' => 'Sent Initial Pay to team',
                'description' => 'Notify the internal team when the initial or full payment is received. Use {{payment_type}} for Initial/Full.',
                'subject' => '{{payment_type}} payment received — {{booking_ref}}',
                'body_html' => $this->starterBody(
                    '{{payment_type}} payment received',
                    'A {{payment_type}} payment has been recorded for booking <strong>{{booking_ref}}</strong>.'
                ),
                'to_roles' => [EmailTemplate::ROLE_TEAM],
                'sort_order' => 10,
            ],
            [
                'key' => 'initial_fg_to_team',
                'name' => 'Sent Initial FG to team',
                'description' => 'Notify the team when the initial or full FG is sent. Use {{payment_type}} for Initial/Full.',
                'subject' => '{{payment_type}} FG sent — {{booking_ref}}',
                'body_html' => $this->starterBody(
                    '{{payment_type}} FG sent',
                    'The {{payment_type}} financial guarantee for booking <strong>{{booking_ref}}</strong> has been prepared.'
                ),
                'to_roles' => [EmailTemplate::ROLE_TEAM],
                'sort_order' => 20,
            ],
            [
                'key' => 'confirm_initial_pay_to_school',
                'name' => 'Confirm Initial Pay paid to school?',
                'description' => 'Notify when initial payment to the school has been confirmed.',
                'subject' => 'Initial pay confirmed with school — {{booking_ref}}',
                'body_html' => $this->starterBody(
                    'Initial pay paid to school',
                    'Initial payment to the school has been confirmed for booking <strong>{{booking_ref}}</strong>.'
                ),
                'to_roles' => [EmailTemplate::ROLE_TEAM],
                'sort_order' => 25,
            ],
            [
                'key' => 'confirm_initial_fg_to_school',
                'name' => 'Confirm Initial FG paid to school?',
                'description' => 'Notify when initial FG payment to the school has been confirmed (sponsored).',
                'subject' => 'Initial FG confirmed with school — {{booking_ref}}',
                'body_html' => $this->starterBody(
                    'Initial FG paid to school',
                    'Initial FG payment to the school has been confirmed for booking <strong>{{booking_ref}}</strong>.'
                ),
                'to_roles' => [EmailTemplate::ROLE_TEAM],
                'sort_order' => 26,
            ],
            [
                'key' => 'confirmation_visa_to_student',
                'name' => 'Sent Confirmation / Visa letter to Student',
                'description' => 'Send confirmation and/or visa letter documents to the student.',
                'subject' => 'Your confirmation & visa letter — {{booking_ref}}',
                'body_html' => $this->starterBody(
                    'Confirmation & visa letter',
                    'Dear {{student_name}}, please find your confirmation and visa letter for <strong>{{school_name}}</strong> attached.'
                ),
                'to_roles' => [EmailTemplate::ROLE_STUDENT],
                'sort_order' => 30,
            ],
            [
                'key' => 'send_visa_to_team',
                'name' => 'Send visa to team',
                'description' => 'Send the student visa documents to the internal team for school submission.',
                'subject' => 'Visa documents for school — {{booking_ref}}',
                'body_html' => $this->starterBody(
                    'Visa documents for school',
                    'Please find the visa documents for booking <strong>{{booking_ref}}</strong> attached. Please send them to the school.'
                ),
                'to_roles' => [EmailTemplate::ROLE_TEAM],
                'sort_order' => 35,
            ],
            [
                'key' => 'confirm_visa_sent_to_school',
                'name' => 'Confirm Visa sent to School? (reminder)',
                'description' => 'Reminder asking the team whether the visa was sent to the school.',
                'subject' => 'Reminder: was visa sent to school? — {{booking_ref}}',
                'body_html' => $this->starterBody(
                    'Confirm visa sent to school',
                    'Friendly reminder: has the visa for booking <strong>{{booking_ref}}</strong> been sent to the school yet?'
                ),
                'to_roles' => [EmailTemplate::ROLE_TEAM],
                'sort_order' => 36,
            ],
            [
                'key' => 'full_pay_to_team',
                'name' => 'Sent full Pay to team',
                'description' => 'Notify the team when the full payment is completed.',
                'subject' => 'Full payment received — {{booking_ref}}',
                'body_html' => $this->starterBody(
                    'Full payment received',
                    'Full payment of <strong>{{amount}}</strong> has been recorded for booking <strong>{{booking_ref}}</strong>.'
                ),
                'to_roles' => [EmailTemplate::ROLE_TEAM],
                'sort_order' => 40,
            ],
            [
                'key' => 'final_fg_to_team',
                'name' => 'Sent final FG to team',
                'description' => 'Notify the team when the final financial guarantee (FG) is sent.',
                'subject' => 'Final FG sent — {{booking_ref}}',
                'body_html' => $this->starterBody(
                    'Final FG sent',
                    'The final financial guarantee for booking <strong>{{booking_ref}}</strong> has been prepared.'
                ),
                'to_roles' => [EmailTemplate::ROLE_TEAM],
                'sort_order' => 50,
            ],
            [
                'key' => 'send_flight_details_to_school',
                'name' => 'Send flight details to school',
                'description' => 'Send student flight details to the team for school submission.',
                'subject' => 'Flight details for school — {{booking_ref}}',
                'body_html' => $this->starterBody(
                    'Flight details for school',
                    'Please find the flight details for <strong>{{student_name}}</strong> (booking <strong>{{booking_ref}}</strong>) attached. Please send them to the school.'
                ),
                'to_roles' => [EmailTemplate::ROLE_TEAM],
                'sort_order' => 55,
            ],
            [
                'key' => 'request_final_accommodation_from_team',
                'name' => 'Request FINAL accommodation details from team',
                'description' => 'Ask the team for final accommodation details to send to the student.',
                'subject' => 'Request final accommodation details — {{booking_ref}}',
                'body_html' => $this->starterBody(
                    'Request final accommodation details',
                    'Please send the final accommodation details for booking <strong>{{booking_ref}}</strong> at <strong>{{school_name}}</strong> so we can share them with the student.'
                ),
                'to_roles' => [EmailTemplate::ROLE_TEAM],
                'sort_order' => 56,
            ],
        ];

        foreach ($templates as $template) {
            $existing = EmailTemplate::query()->where('key', $template['key'])->first();

            EmailTemplate::query()->updateOrCreate(
                ['key' => $template['key']],
                [
                    'name' => $template['name'],
                    'description' => $template['description'],
                    'subject' => $template['subject'],
                    'body_html' => $template['body_html'],
                    'from_name' => $existing?->from_name ?: 'Course English',
                    'from_email' => $existing?->from_email ?: 'booking@courseenglish.com',
                    'to_roles' => $template['to_roles'],
                    // Preserve configured recipients on re-seed.
                    'to_emails' => $existing?->to_emails ?? [],
                    'cc_emails' => $existing?->cc_emails ?? [],
                    'bcc_emails' => $existing?->bcc_emails ?? [],
                    'is_active' => $existing?->is_active ?? true,
                    'sort_order' => $template['sort_order'],
                ]
            );
        }
    }

    private function starterBody(string $heading, string $intro): string
    {
        return <<<HTML
<div style="font-family: Arial, Helvetica, sans-serif; color: #102233; line-height: 1.6;">
  <h2 style="margin: 0 0 12px; color: #0057B7;">{$heading}</h2>
  <p style="margin: 0 0 16px;">{$intro}</p>
  <p style="margin: 0 0 8px;"><strong>Student:</strong> {{student_name}}</p>
  <p style="margin: 0 0 8px;"><strong>School:</strong> {{school_name}}</p>
  <p style="margin: 0 0 8px;"><strong>Booking:</strong> {{booking_ref}}</p>
  <p style="margin: 24px 0 0; color: #64748b; font-size: 13px;">— Course English</p>
</div>
HTML;
    }
}
