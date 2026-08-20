@extends('layouts.admin')

@section('title', 'Edit Follow-up')
@section('header', 'Edit Follow-up #'.$followup->id)

@section('content')
<div class="max-w-4xl">
    @include('admin.counsellor-followups._form', ['followup' => $followup])
</div>
@endsection
