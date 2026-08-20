<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\EmailTemplate;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\View\View;

class EmailTemplateController extends Controller
{
    public function index(Request $request): View
    {
        $templates = EmailTemplate::query()
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get();

        $activeKey = $request->query('tab');
        if (!$activeKey || !$templates->contains('key', $activeKey)) {
            $activeKey = $templates->first()?->key;
        }

        return view('admin.emails.index', [
            'templates' => $templates,
            'activeKey' => $activeKey,
            'placeholders' => [
                '{{student_name}}',
                '{{booking_ref}}',
                '{{amount}}',
                '{{school_name}}',
                '{{start_date}}',
                '{{weeks}}',
                '{{payment_type}}',
                '{{attachment_items}}',
            ],
        ]);
    }

    public function update(Request $request, EmailTemplate $emailTemplate): RedirectResponse
    {
        $data = $request->validate([
            'subject' => ['required', 'string', 'max:255'],
            'body_html' => ['nullable', 'string'],
            'to_emails' => ['nullable', 'string'],
            'cc_emails' => ['nullable', 'string'],
            'bcc_emails' => ['nullable', 'string'],
        ]);

        $emailTemplate->update([
            'subject' => $data['subject'],
            'body_html' => $data['body_html'] ?? '',
            'to_emails' => $this->parseEmailList($data['to_emails'] ?? ''),
            'cc_emails' => $this->parseEmailList($data['cc_emails'] ?? ''),
            'bcc_emails' => $this->parseEmailList($data['bcc_emails'] ?? ''),
            'updated_by' => $request->user()?->id,
        ]);

        return redirect()
            ->route('admin.emails.index', ['tab' => $emailTemplate->key])
            ->with('success', 'Email template saved.');
    }

    /** @return list<string> */
    private function parseEmailList(?string $value): array
    {
        if (!filled($value)) {
            return [];
        }

        $parts = preg_split('/[\s,;]+/', $value) ?: [];
        $emails = [];

        foreach ($parts as $part) {
            $email = strtolower(trim($part));
            if ($email !== '' && filter_var($email, FILTER_VALIDATE_EMAIL)) {
                $emails[] = $email;
            }
        }

        return array_values(array_unique($emails));
    }
}
