@extends('layouts.admin')

@section('title', 'Accommodations')
@section('header', 'Accommodations')

@section('content')
<div class="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
    <form method="GET" class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6 gap-4 flex-1">
        <div>
            <label class="block text-sm font-medium mb-1">Search</label>
            <input type="text" name="search" value="{{ request('search') }}" placeholder="Name, school, city…" class="w-full px-4 py-2 border rounded-lg bg-white dark:bg-gray-700">
        </div>
        <div>
            <label class="block text-sm font-medium mb-1">School</label>
            <select name="school_id" class="w-full px-4 py-2 border rounded-lg bg-white dark:bg-gray-700">
                <option value="">All Schools</option>
                @foreach($schools as $school)
                    <option value="{{ $school->id }}" {{ (string) request('school_id') === (string) $school->id ? 'selected' : '' }}>{{ $school->name_en }}</option>
                @endforeach
            </select>
        </div>
        <div>
            <label class="block text-sm font-medium mb-1">Branch</label>
            <select name="branch_id" class="w-full px-4 py-2 border rounded-lg bg-white dark:bg-gray-700">
                <option value="">All Branches</option>
                @foreach($branches as $branch)
                    <option value="{{ $branch->id }}" {{ (string) request('branch_id') === (string) $branch->id ? 'selected' : '' }}>
                        {{ $branch->school?->name_en }} — {{ $branch->city?->name }}
                    </option>
                @endforeach
            </select>
        </div>
        <div>
            <label class="block text-sm font-medium mb-1">Type</label>
            <select name="accommodation_type_id" class="w-full px-4 py-2 border rounded-lg bg-white dark:bg-gray-700">
                <option value="">All Types</option>
                @foreach($types as $type)
                    <option value="{{ $type->id }}" {{ (string) request('accommodation_type_id') === (string) $type->id ? 'selected' : '' }}>{{ $type->name_en }}</option>
                @endforeach
            </select>
        </div>
        <div>
            <label class="block text-sm font-medium mb-1">Status</label>
            <select name="is_active" class="w-full px-4 py-2 border rounded-lg bg-white dark:bg-gray-700">
                <option value="">All</option>
                <option value="yes" {{ request('is_active') === 'yes' ? 'selected' : '' }}>Active</option>
                <option value="no" {{ request('is_active') === 'no' ? 'selected' : '' }}>Inactive</option>
            </select>
        </div>
        <div class="flex items-end gap-2">
            <button class="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg text-sm font-medium">Filter</button>
            <a href="{{ route('admin.language-school-accommodations.index') }}" class="bg-gray-100 dark:bg-gray-700 px-4 py-2 rounded-lg text-sm font-medium">Reset</a>
        </div>
    </form>
    <a href="{{ route('admin.language-school-accommodations.create') }}" class="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 shrink-0">
        <i class="fa-solid fa-plus"></i> Add Accommodation
    </a>
</div>

<div class="bg-white dark:bg-gray-800 shadow-sm border border-gray-100 dark:border-gray-700 rounded-xl overflow-hidden">
    <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
            <thead>
                <tr class="bg-gray-50 dark:bg-gray-750 text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wider">
                    <th class="px-6 py-4 font-semibold">Accommodation / Branch</th>
                    <th class="px-6 py-4 font-semibold">Type</th>
                    <th class="px-6 py-4 font-semibold">Weekly Fee</th>
                    <th class="px-6 py-4 font-semibold text-center">Status</th>
                    <th class="px-6 py-4 font-semibold text-right">Actions</th>
                </tr>
            </thead>
            <tbody class="divide-y divide-gray-100 dark:divide-gray-700">
                @forelse($accommodations as $acc)
                <tr class="hover:bg-gray-50 dark:hover:bg-gray-750 transition-colors">
                    <td class="px-6 py-4">
                        <div class="flex flex-col">
                            <span class="text-sm font-bold text-gray-900 dark:text-white">{{ $acc->name }}</span>
                            <span class="text-xs text-primary-600 font-medium">{{ $acc->branch->school->name_en }} ({{ $acc->branch->city->name }})</span>
                        </div>
                    </td>
                    <td class="px-6 py-4">
                        <span class="text-sm text-gray-600 dark:text-gray-400">{{ $acc->type->name_en }}</span>
                    </td>
                    <td class="px-6 py-4">
                        <span class="text-sm font-bold text-gray-900 dark:text-white">${{ number_format($acc->weekly_fee, 2) }}</span>
                    </td>
                    <td class="px-6 py-4 text-center">
                        <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium {{ $acc->is_active === 'yes' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800' }}">
                            {{ ucfirst($acc->is_active) }}
                        </span>
                    </td>
                    <td class="px-6 py-4 text-right">
                        <div class="flex justify-end gap-2">
                            <a href="{{ route('admin.language-school-accommodations.edit', $acc) }}" class="text-gray-400 hover:text-primary-600 transition-colors p-1">
                                <i class="fa-solid fa-pen-to-square"></i>
                            </a>
                            <form action="{{ route('admin.language-school-accommodations.destroy', $acc) }}" method="POST" onsubmit="return confirm('Delete this accommodation?')">
                                @csrf
                                @method('DELETE')
                                <button type="submit" class="text-gray-400 hover:text-red-600 transition-colors p-1">
                                    <i class="fa-solid fa-trash-can"></i>
                                </button>
                            </form>
                        </div>
                    </td>
                </tr>
                @empty
                <tr><td colspan="5" class="px-6 py-10 text-center text-gray-500 italic">No accommodations found.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>
    <div class="px-6 py-4 bg-gray-50 dark:bg-gray-750 border-t border-gray-100 dark:border-gray-700">{{ $accommodations->links() }}</div>
</div>
@endsection
