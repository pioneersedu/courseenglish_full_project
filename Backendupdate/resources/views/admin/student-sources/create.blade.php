@extends('layouts.admin')

@section('title', 'Add Student Source')
@section('header', 'Add Student Source')

@section('content')
<div class="max-w-2xl">
    @include('admin.student-sources._form', ['source' => new \App\Models\StudentSource()])
</div>
@endsection
