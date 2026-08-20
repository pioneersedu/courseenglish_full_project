@extends('layouts.admin')

@section('title', 'Edit Accommodation Promotion')
@section('header', 'Edit Accommodation Promotion')

@section('content')
<div class="max-w-4xl">
    <div class="mb-6">
        <a href="{{ route('admin.language-school-accommodation-promotions.index') }}" class="text-sm text-gray-500 hover:text-primary-600 flex items-center gap-1 transition-colors">
            <i class="fa-solid fa-arrow-left"></i> Back
        </a>
    </div>

    <form action="{{ route('admin.language-school-accommodation-promotions.update', $promotion) }}" method="POST" class="space-y-6">
        @csrf
        @method('PUT')
        <div class="bg-white dark:bg-gray-800 shadow-sm border border-gray-100 dark:border-gray-700 rounded-xl p-6 space-y-6">
            <div>
                <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Accommodation *</label>
                <select name="accommodation_id" required class="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white">
                    @foreach($accommodations as $acc)
                        <option value="{{ $acc->id }}" @selected(old('accommodation_id', $promotion->accommodation_id) == $acc->id)>
                            {{ $acc->name }} ({{ $acc->branch->school->name_en ?? '' }} — {{ $acc->branch->city->name ?? '' }})
                        </option>
                    @endforeach
                </select>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                    <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Name</label>
                    <input type="text" name="name" value="{{ old('name', $promotion->name) }}" class="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white">
                </div>
                <div>
                    <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Discount type *</label>
                    <select name="discount_type" required class="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white">
                        <option value="percentage" @selected(old('discount_type', $promotion->discount_type) === 'percentage')>Percentage</option>
                        <option value="flat" @selected(old('discount_type', $promotion->discount_type) === 'flat')>Flat amount</option>
                    </select>
                </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                    <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Valid from</label>
                    <input type="date" name="promo_from" value="{{ old('promo_from', optional($promotion->promo_from)->format('Y-m-d')) }}" class="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white">
                </div>
                <div>
                    <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Valid to</label>
                    <input type="date" name="promo_to" value="{{ old('promo_to', optional($promotion->promo_to)->format('Y-m-d')) }}" class="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white">
                </div>
                <div>
                    <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Status *</label>
                    <select name="is_active" required class="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white">
                        <option value="1" @selected(old('is_active', $promotion->is_active ? '1' : '0') == '1')>Active</option>
                        <option value="0" @selected(old('is_active', $promotion->is_active ? '1' : '0') == '0')>Inactive</option>
                    </select>
                </div>
            </div>

            @include('admin.partials.week-tier-fields', ['existingTiers' => $promotion->tiers])
        </div>

        <div class="flex justify-end">
            <button type="submit" class="bg-primary-600 hover:bg-primary-700 text-white px-8 py-3 rounded-lg font-semibold">Update Promotion</button>
        </div>
    </form>
</div>
@endsection
