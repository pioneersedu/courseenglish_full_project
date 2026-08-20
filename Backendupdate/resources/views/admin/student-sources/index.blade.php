@extends('layouts.admin')

@section('title', 'Student Sources')
@section('header', 'Student Sources')

@section('content')
<div class="max-w-6xl">
    <div class="mb-6 flex items-center justify-between">
        <p class="text-sm text-gray-500">Catalog of acquisition channels used when students are created or register.</p>
        <a href="{{ route('admin.student-sources.create') }}" class="rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700">Add source</a>
    </div>

    <div class="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
        <table class="min-w-full divide-y divide-gray-100 text-sm dark:divide-gray-700">
            <thead class="bg-gray-50 dark:bg-gray-900/40">
                <tr>
                    <th class="px-4 py-3 text-left font-medium text-gray-500">Code</th>
                    <th class="px-4 py-3 text-left font-medium text-gray-500">Name</th>
                    <th class="px-4 py-3 text-left font-medium text-gray-500">Category</th>
                    <th class="px-4 py-3 text-left font-medium text-gray-500">Commission</th>
                    <th class="px-4 py-3 text-left font-medium text-gray-500">Selectable</th>
                    <th class="px-4 py-3 text-left font-medium text-gray-500">Active</th>
                    <th class="px-4 py-3 text-right font-medium text-gray-500">Actions</th>
                </tr>
            </thead>
            <tbody class="divide-y divide-gray-100 dark:divide-gray-700">
                @forelse($sources as $source)
                    <tr>
                        <td class="px-4 py-3 font-mono text-xs">{{ $source->code }}</td>
                        <td class="px-4 py-3">
                            <div class="font-medium text-gray-900 dark:text-white">{{ $source->name }}</div>
                            @if($source->name_ar)
                                <div class="text-xs text-gray-500">{{ $source->name_ar }}</div>
                            @endif
                        </td>
                        <td class="px-4 py-3 capitalize">{{ $source->category }}</td>
                        <td class="px-4 py-3">{{ number_format($source->commission_percent, 2) }}%</td>
                        <td class="px-4 py-3">{{ $source->is_selectable ? 'Yes' : 'No' }}</td>
                        <td class="px-4 py-3">{{ $source->is_active ? 'Yes' : 'No' }}</td>
                        <td class="px-4 py-3 text-right">
                            <a href="{{ route('admin.student-sources.edit', $source) }}" class="text-primary-600 hover:text-primary-700">Edit</a>
                        </td>
                    </tr>
                @empty
                    <tr>
                        <td colspan="7" class="px-4 py-8 text-center text-gray-500">No student sources yet. Run the seeder or add one.</td>
                    </tr>
                @endforelse
            </tbody>
        </table>
    </div>

    <div class="mt-4">{{ $sources->links() }}</div>
</div>
@endsection
