<form method="POST" action="{{ $source->exists ? route('admin.student-sources.update', $source) : route('admin.student-sources.store') }}" class="space-y-4 rounded-xl border border-gray-100 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800">
    @csrf
    @if($source->exists)
        @method('PUT')
    @endif

    <div>
        <label class="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Code</label>
        <input type="text" name="code" value="{{ old('code', $source->code) }}" class="w-full rounded-lg border-gray-300 dark:border-gray-600 dark:bg-gray-900" required>
    </div>
    <div>
        <label class="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Name (EN)</label>
        <input type="text" name="name" value="{{ old('name', $source->name) }}" class="w-full rounded-lg border-gray-300 dark:border-gray-600 dark:bg-gray-900" required>
    </div>
    <div>
        <label class="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Name (AR)</label>
        <input type="text" name="name_ar" value="{{ old('name_ar', $source->name_ar) }}" class="w-full rounded-lg border-gray-300 dark:border-gray-600 dark:bg-gray-900">
    </div>
    <div class="grid gap-4 md:grid-cols-2">
        <div>
            <label class="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Commission %</label>
            <input type="number" step="0.01" min="0" max="100" name="commission_percent" value="{{ old('commission_percent', $source->commission_percent ?? 0) }}" class="w-full rounded-lg border-gray-300 dark:border-gray-600 dark:bg-gray-900" required>
        </div>
        <div>
            <label class="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Sort order</label>
            <input type="number" min="0" name="sort_order" value="{{ old('sort_order', $source->sort_order ?? 0) }}" class="w-full rounded-lg border-gray-300 dark:border-gray-600 dark:bg-gray-900">
        </div>
    </div>
    <div>
        <label class="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Category</label>
        <select name="category" class="w-full rounded-lg border-gray-300 dark:border-gray-600 dark:bg-gray-900" required>
            @foreach(['organic' => 'Organic / platform', 'partner' => 'Partner / referral', 'staff' => 'Staff created'] as $value => $label)
                <option value="{{ $value }}" @selected(old('category', $source->category ?? 'organic') === $value)>{{ $label }}</option>
            @endforeach
        </select>
    </div>
    <div class="flex flex-wrap gap-6">
        <label class="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
            <input type="checkbox" name="is_active" value="1" @checked(old('is_active', $source->is_active ?? true))>
            Active
        </label>
        <label class="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
            <input type="checkbox" name="is_selectable" value="1" @checked(old('is_selectable', $source->is_selectable ?? true))>
            Selectable in counsellor form
        </label>
    </div>

    <div class="flex gap-3 pt-2">
        <button type="submit" class="rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700">Save</button>
        <a href="{{ route('admin.student-sources.index') }}" class="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 dark:border-gray-600 dark:text-gray-300">Cancel</a>
    </div>
</form>
