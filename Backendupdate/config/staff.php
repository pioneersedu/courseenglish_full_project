<?php

return [
    /*
    |--------------------------------------------------------------------------
    | Default counsellor for student bookings
    |--------------------------------------------------------------------------
    |
    | When a student books from the public site, bookings are auto-assigned
    | to this counsellor (if set). Leave empty to use the first active
    | counsellor account.
    |
    */
    'default_counsellor_id' => env('STAFF_DEFAULT_COUNSELLOR_ID'),
];
