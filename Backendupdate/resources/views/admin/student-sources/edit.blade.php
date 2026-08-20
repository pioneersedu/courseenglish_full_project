@extends('layouts.admin')

@section('title', 'Edit Student Source')
@section('header', 'Edit Student Source')

@section('content')
<div class="max-w-2xl">
    @include('admin.student-sources._form', ['source' => $source])
</div>
@endsection
