@extends('layouts.admin')

@section('title', 'Create Follow-up')
@section('header', 'Create Follow-up')

@section('content')
<div class="max-w-4xl">
    @include('admin.counsellor-followups._form')
</div>
@endsection
