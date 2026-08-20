<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Address;
use Illuminate\Mail\Mailables\Attachment;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class FollowupTemplateMail extends Mailable
{
    use Queueable, SerializesModels;

    /**
     * @param  list<array{path: string, name: string, mime?: string|null}>  $attachmentFiles
     */
    public function __construct(
        public string $emailSubject,
        public string $htmlBody,
        public ?string $fromEmail = null,
        public ?string $fromName = null,
        public array $attachmentFiles = [],
    ) {}

    public function envelope(): Envelope
    {
        $from = null;
        if ($this->fromEmail) {
            $from = new Address($this->fromEmail, $this->fromName ?: '');
        }

        return new Envelope(
            subject: $this->emailSubject,
            from: $from,
        );
    }

    public function content(): Content
    {
        return new Content(
            htmlString: $this->htmlBody,
        );
    }

    /**
     * @return array<int, Attachment>
     */
    public function attachments(): array
    {
        $list = [];
        foreach ($this->attachmentFiles as $file) {
            $path = $file['path'] ?? null;
            if (! $path || ! is_file($path)) {
                continue;
            }
            $attachment = Attachment::fromPath($path)
                ->as($file['name'] ?? basename($path));
            if (! empty($file['mime'])) {
                $attachment = $attachment->withMime($file['mime']);
            }
            $list[] = $attachment;
        }

        return $list;
    }
}
