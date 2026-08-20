@extends('layouts.admin')

@section('title', 'School Branches')
@section('header', 'Branches')

@section('content')
<div class="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
    <form method="GET" class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6 gap-4 flex-1">
        <div>
            <label class="block text-sm font-medium mb-1">Search</label>
            <input type="text" name="search" value="{{ request('search') }}" placeholder="School, city, slug…" class="w-full px-4 py-2 border rounded-lg bg-white dark:bg-gray-700">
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
            <label class="block text-sm font-medium mb-1">Country</label>
            <select name="country_id" class="w-full px-4 py-2 border rounded-lg bg-white dark:bg-gray-700">
                <option value="">All Countries</option>
                @foreach($countries as $country)
                    <option value="{{ $country->id }}" {{ (string) request('country_id') === (string) $country->id ? 'selected' : '' }}>{{ $country->name }}</option>
                @endforeach
            </select>
        </div>
        <div>
            <label class="block text-sm font-medium mb-1">City</label>
            <select name="city_id" class="w-full px-4 py-2 border rounded-lg bg-white dark:bg-gray-700">
                <option value="">All Cities</option>
                @foreach($cities as $city)
                    <option value="{{ $city->id }}" {{ (string) request('city_id') === (string) $city->id ? 'selected' : '' }}>{{ $city->name }}</option>
                @endforeach
            </select>
        </div>
        <div>
            <label class="block text-sm font-medium mb-1">Active</label>
            <select name="is_active" class="w-full px-4 py-2 border rounded-lg bg-white dark:bg-gray-700">
                <option value="">All</option>
                <option value="yes" {{ request('is_active') === 'yes' ? 'selected' : '' }}>Yes</option>
                <option value="no" {{ request('is_active') === 'no' ? 'selected' : '' }}>No</option>
            </select>
        </div>
        <div class="flex items-end gap-2">
            <button class="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg text-sm font-medium">Filter</button>
            <a href="{{ route('admin.language-school-branches.index') }}" class="bg-gray-100 dark:bg-gray-700 px-4 py-2 rounded-lg text-sm font-medium">Reset</a>
        </div>
    </form>
    <a href="{{ route('admin.language-school-branches.create') }}" class="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 shrink-0">
        <i class="fa-solid fa-plus"></i> Add Branch
    </a>
</div>

<div class="bg-white dark:bg-gray-800 shadow-sm border border-gray-100 dark:border-gray-700 rounded-xl overflow-hidden">
    <table class="w-full text-left border-collapse">
        <thead>
            <tr class="bg-gray-50 dark:bg-gray-750 text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wider">
                <th class="px-6 py-4 font-semibold">School</th>
                <th class="px-6 py-4 font-semibold">City</th>
                <th class="px-6 py-4 font-semibold">Accreditations</th>
                <th class="px-6 py-4 font-semibold text-center">Active</th>
                <th class="px-6 py-4 font-semibold text-right">Actions</th>
            </tr>
        </thead>
        <tbody class="divide-y divide-gray-100 dark:divide-gray-700">
            @forelse($branches as $branch)
            <tr class="hover:bg-gray-50 dark:hover:bg-gray-750 transition-colors">
                <td class="px-6 py-4">
                    <p class="text-sm font-semibold text-gray-900 dark:text-white">{{ $branch->school->name_en }}</p>
                </td>
                <td class="px-6 py-4">
                    <p class="text-sm text-gray-700 dark:text-gray-300">{{ $branch->city->name }}</p>
                    @if($branch->city?->country)
                        <p class="text-xs text-gray-500">{{ $branch->city->country->name }}</p>
                    @endif
                </td>
                <td class="px-6 py-4">
                    @if($branch->accreditations->isNotEmpty())
                        <div class="flex flex-wrap gap-2">
                            @foreach($branch->accreditations as $accreditation)
                                <span class="inline-flex items-center gap-2 rounded-full border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 px-3 py-1 text-xs text-gray-700 dark:text-gray-300">
                                    @if($accreditation->logo)
                                        <img src="{{ Storage::url($accreditation->logo) }}" alt="{{ $accreditation->name }}" class="h-4 w-4 object-contain">
                                    @endif
                                    {{ $accreditation->name }}
                                </span>
                            @endforeach
                        </div>
                    @else
                        <span class="text-xs text-gray-400">No accreditations</span>
                    @endif
                </td>
                <td class="px-6 py-4 text-center">
                    <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide {{ $branch->is_active == 'yes' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600' }}">
                        {{ $branch->is_active }}
                    </span>
                </td>
                <td class="px-6 py-4 text-right">
                    <div class="flex justify-end gap-2">
                        <a href="{{ route('admin.language-school-branches.edit', $branch) }}" class="text-gray-400 hover:text-primary-600 transition-colors p-1">
                            <i class="fa-solid fa-pen-to-square"></i>
                        </a>
                        <form action="{{ route('admin.language-school-branches.destroy', $branch) }}" method="POST" onsubmit="return confirm('Are you sure?')">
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
            <tr>
                <td colspan="5" class="px-6 py-10 text-center text-gray-500">No branches found.</td>
            </tr>
            @endforelse
        </tbody>
    </table>
    <div class="px-6 py-4 bg-gray-50 dark:bg-gray-750 border-t border-gray-100 dark:border-gray-700">
        {{ $branches->links() }}
    </div>
</div>
@endsection
