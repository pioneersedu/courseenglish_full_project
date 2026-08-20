@extends('layouts.admin')

@section('title', 'Email Templates')
@section('header', 'Emails')

@section('content')
@php
    $inputClass = 'w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-900 shadow-sm focus:border-primary-500 focus:ring-2 focus:ring-primary-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white';
    $labelClass = 'mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300';
    $bodies = [];
    foreach ($templates as $template) {
        $bodies[$template->key] = old('body_html', $template->body_html ?? '');
    }
@endphp

<style>
    .email-rte-toolbar button[data-active="true"] {
        background: #dbeafe;
        color: #1d4ed8;
    }
    .email-rte-editor:empty:before {
        content: attr(data-placeholder);
        color: #94a3b8;
        pointer-events: none;
    }
    .email-rte-editor:focus {
        outline: none;
    }
    .email-rte-editor h1,
    .email-rte-editor h2,
    .email-rte-editor h3 {
        font-weight: 700;
        margin: 0 0 0.5em;
        color: #0f172a;
    }
    .email-rte-editor h2 { font-size: 1.25rem; color: #0057B7; }
    .email-rte-editor p { margin: 0 0 0.75em; }
    .email-rte-editor ul,
    .email-rte-editor ol { margin: 0 0 0.75em; padding-inline-start: 1.25rem; }
    .email-rte-editor a { color: #2563eb; text-decoration: underline; }
</style>

<div
    class="space-y-6"
    x-data="emailTemplateEditor(@js($activeKey), @js($bodies))"
>
    <div>
        <h3 class="text-xl font-semibold text-gray-900 dark:text-white">Email templates</h3>
        <p class="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Edit default To / CC / BCC, subject, and body. Files are attached when sending elsewhere — not here.
        </p>
    </div>

    @if ($errors->any())
        <div class="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-900/30 dark:text-red-300">
            <p class="font-medium">Please fix the following:</p>
            <ul class="mt-1 list-disc ps-5">
                @foreach ($errors->all() as $error)
                    <li>{{ $error }}</li>
                @endforeach
            </ul>
        </div>
    @endif

    @if ($templates->isEmpty())
        <div class="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center dark:border-gray-600 dark:bg-gray-800">
            <i class="fa-solid fa-envelope-open-text mb-3 text-3xl text-gray-300"></i>
            <p class="text-sm text-gray-600 dark:text-gray-300">No email templates yet. Run the seeder:</p>
            <code class="mt-2 inline-block rounded-lg bg-gray-100 px-3 py-1.5 text-xs text-gray-700 dark:bg-gray-700 dark:text-gray-200">php artisan db:seed --class=EmailTemplateSeeder</code>
        </div>
    @else
        <div class="rounded-2xl border border-gray-200 bg-white p-2 shadow-sm dark:border-gray-700 dark:bg-gray-800">
            <div class="flex gap-2 overflow-x-auto pb-1">
                @foreach ($templates as $template)
                    <button
                        type="button"
                        @click="setTab(@js($template->key))"
                        :class="tab === @js($template->key)
                            ? 'bg-primary-600 text-white shadow-sm'
                            : 'text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700'"
                        class="inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors"
                    >
                        <span class="flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold"
                              :class="tab === @js($template->key) ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-300'">
                            {{ $loop->iteration }}
                        </span>
                        <span>{{ $template->name }}</span>
                    </button>
                @endforeach
            </div>
        </div>

        @foreach ($templates as $template)
            @php
                $toEmails = old('to_emails', implode(', ', $template->to_emails ?? []));
                $ccEmails = old('cc_emails', implode(', ', $template->cc_emails ?? []));
                $bccEmails = old('bcc_emails', implode(', ', $template->bcc_emails ?? []));
            @endphp

            <div x-show="tab === @js($template->key)" x-cloak>
                <div class="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
                    <div class="border-b border-gray-100 px-6 py-5 dark:border-gray-700">
                        <h4 class="text-lg font-semibold text-gray-900 dark:text-white">{{ $template->name }}</h4>
                        @if ($template->description)
                            <p class="mt-1 text-sm text-gray-500 dark:text-gray-400">{{ $template->description }}</p>
                        @endif
                    </div>

                    <form
                        action="{{ route('admin.emails.update', $template) }}"
                        method="POST"
                        class="space-y-6 p-6"
                        @submit="syncEditor(@js($template->key))"
                    >
                        @csrf
                        @method('PUT')

                        <div class="grid gap-4 md:grid-cols-3">
                            <div>
                                <label class="{{ $labelClass }}" for="to_emails-{{ $template->id }}">To emails</label>
                                <input
                                    id="to_emails-{{ $template->id }}"
                                    type="text"
                                    name="to_emails"
                                    value="{{ $toEmails }}"
                                    placeholder="ops@example.com, finance@example.com"
                                    class="{{ $inputClass }}"
                                >
                                <p class="mt-1 text-xs text-gray-400">Comma-separated</p>
                            </div>
                            <div>
                                <label class="{{ $labelClass }}" for="cc_emails-{{ $template->id }}">CC</label>
                                <input
                                    id="cc_emails-{{ $template->id }}"
                                    type="text"
                                    name="cc_emails"
                                    value="{{ $ccEmails }}"
                                    placeholder="optional"
                                    class="{{ $inputClass }}"
                                >
                            </div>
                            <div>
                                <label class="{{ $labelClass }}" for="bcc_emails-{{ $template->id }}">BCC</label>
                                <input
                                    id="bcc_emails-{{ $template->id }}"
                                    type="text"
                                    name="bcc_emails"
                                    value="{{ $bccEmails }}"
                                    placeholder="optional"
                                    class="{{ $inputClass }}"
                                >
                            </div>
                        </div>

                        <div>
                            <label class="{{ $labelClass }}" for="subject-{{ $template->id }}">Subject</label>
                            <input
                                id="subject-{{ $template->id }}"
                                type="text"
                                name="subject"
                                value="{{ old('subject', $template->subject) }}"
                                required
                                class="{{ $inputClass }}"
                            >
                        </div>

                        <div>
                            <div class="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                                <label class="{{ $labelClass }} !mb-0">Body</label>
                                <div class="flex flex-wrap gap-1.5">
                                    @foreach ($placeholders as $token)
                                        <button
                                            type="button"
                                            @click="insertPlaceholder(@js($template->key), @js($token))"
                                            class="rounded-md bg-slate-100 px-2 py-1 font-mono text-[11px] text-slate-600 transition hover:bg-primary-50 hover:text-primary-700 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-primary-900/40 dark:hover:text-primary-200"
                                        >{{ $token }}</button>
                                    @endforeach
                                </div>
                            </div>

                            <div class="overflow-hidden rounded-xl border border-gray-300 bg-white shadow-sm dark:border-gray-600 dark:bg-gray-700">
                                <div class="email-rte-toolbar flex flex-wrap items-center gap-1 border-b border-gray-200 bg-slate-50 px-2 py-2 dark:border-gray-600 dark:bg-slate-800">
                                    <button type="button" class="rounded-md px-2.5 py-1.5 text-sm font-semibold text-gray-700 hover:bg-white dark:text-gray-200 dark:hover:bg-gray-700" title="Bold" @mousedown.prevent="format(@js($template->key), 'bold')"><i class="fa-solid fa-bold"></i></button>
                                    <button type="button" class="rounded-md px-2.5 py-1.5 text-sm italic text-gray-700 hover:bg-white dark:text-gray-200 dark:hover:bg-gray-700" title="Italic" @mousedown.prevent="format(@js($template->key), 'italic')"><i class="fa-solid fa-italic"></i></button>
                                    <button type="button" class="rounded-md px-2.5 py-1.5 text-sm text-gray-700 underline hover:bg-white dark:text-gray-200 dark:hover:bg-gray-700" title="Underline" @mousedown.prevent="format(@js($template->key), 'underline')"><i class="fa-solid fa-underline"></i></button>
                                    <span class="mx-1 h-5 w-px bg-gray-200 dark:bg-gray-600"></span>
                                    <button type="button" class="rounded-md px-2.5 py-1.5 text-sm text-gray-700 hover:bg-white dark:text-gray-200 dark:hover:bg-gray-700" title="Bullet list" @mousedown.prevent="format(@js($template->key), 'insertUnorderedList')"><i class="fa-solid fa-list-ul"></i></button>
                                    <button type="button" class="rounded-md px-2.5 py-1.5 text-sm text-gray-700 hover:bg-white dark:text-gray-200 dark:hover:bg-gray-700" title="Numbered list" @mousedown.prevent="format(@js($template->key), 'insertOrderedList')"><i class="fa-solid fa-list-ol"></i></button>
                                    <span class="mx-1 h-5 w-px bg-gray-200 dark:bg-gray-600"></span>
                                    <button type="button" class="rounded-md px-2.5 py-1.5 text-sm text-gray-700 hover:bg-white dark:text-gray-200 dark:hover:bg-gray-700" title="Heading" @mousedown.prevent="format(@js($template->key), 'formatBlock', 'h2')"><i class="fa-solid fa-heading"></i></button>
                                    <button type="button" class="rounded-md px-2.5 py-1.5 text-sm text-gray-700 hover:bg-white dark:text-gray-200 dark:hover:bg-gray-700" title="Paragraph" @mousedown.prevent="format(@js($template->key), 'formatBlock', 'p')"><i class="fa-solid fa-paragraph"></i></button>
                                    <button type="button" class="rounded-md px-2.5 py-1.5 text-sm text-gray-700 hover:bg-white dark:text-gray-200 dark:hover:bg-gray-700" title="Link" @mousedown.prevent="insertLink(@js($template->key))"><i class="fa-solid fa-link"></i></button>
                                    <button type="button" class="rounded-md px-2.5 py-1.5 text-sm text-gray-700 hover:bg-white dark:text-gray-200 dark:hover:bg-gray-700" title="Clear formatting" @mousedown.prevent="format(@js($template->key), 'removeFormat')"><i class="fa-solid fa-eraser"></i></button>
                                </div>

                                <div
                                    id="editor-{{ $template->key }}"
                                    class="email-rte-editor min-h-[320px] px-4 py-3 text-sm leading-relaxed text-gray-900 dark:text-gray-100"
                                    contenteditable="true"
                                    role="textbox"
                                    aria-multiline="true"
                                    data-placeholder="Write the email body…"
                                    x-init="mountEditor(@js($template->key), $el)"
                                    @input="syncEditor(@js($template->key))"
                                    @blur="syncEditor(@js($template->key))"
                                ></div>

                                <textarea
                                    id="body-{{ $template->key }}"
                                    name="body_html"
                                    class="hidden"
                                    x-model="bodies[@js($template->key)]"
                                >{{ old('body_html', $template->body_html) }}</textarea>
                            </div>
                            <p class="mt-1.5 text-xs text-gray-400">HTML stays hidden — use the toolbar and placeholder chips above.</p>
                        </div>

                        <div class="flex flex-wrap items-center justify-end gap-3 border-t border-gray-100 pt-5 dark:border-gray-700">
                            <button
                                type="submit"
                                class="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-700"
                            >
                                <i class="fa-solid fa-floppy-disk"></i>
                                Save template
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        @endforeach
    @endif
</div>

<script>
    function emailTemplateEditor(activeKey, initialBodies) {
        return {
            tab: activeKey,
            bodies: initialBodies || {},
            editorEls: {},

            setTab(key) {
                this.tab = key;
                this.$nextTick(() => {
                    const el = this.editorEls[key];
                    if (el && el.innerHTML !== (this.bodies[key] || '')) {
                        el.innerHTML = this.bodies[key] || '';
                    }
                });
            },

            mountEditor(key, el) {
                this.editorEls[key] = el;
                el.innerHTML = this.bodies[key] || '';
            },

            syncEditor(key) {
                const el = this.editorEls[key];
                if (!el) return;
                this.bodies[key] = el.innerHTML;
            },

            focusEditor(key) {
                const el = this.editorEls[key];
                if (!el) return null;
                el.focus();
                return el;
            },

            format(key, command, value = null) {
                this.focusEditor(key);
                document.execCommand(command, false, value);
                this.syncEditor(key);
            },

            insertLink(key) {
                this.focusEditor(key);
                const url = window.prompt('Link URL');
                if (!url) return;
                document.execCommand('createLink', false, url);
                this.syncEditor(key);
            },

            insertPlaceholder(key, token) {
                const el = this.focusEditor(key);
                if (!el) return;

                if (document.queryCommandSupported('insertText')) {
                    document.execCommand('insertText', false, token);
                } else {
                    document.execCommand('insertHTML', false, token);
                }
                this.syncEditor(key);
            },
        };
    }
</script>
@endsection
