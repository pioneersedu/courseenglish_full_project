@php
    $tiers = old('tier_cat')
        ? collect(old('tier_cat'))->map(fn ($cat, $i) => ['weeks_from' => $cat, 'value' => old('tier_value.'.$i)])
        : collect($existingTiers ?? []);
    while ($tiers->count() < 3) {
        $tiers->push(['weeks_from' => '', 'value' => '']);
    }
@endphp

<div class="space-y-3">
    <p class="text-sm text-gray-500">Week tiers: first column is weeks_from (e.g. 1, 11). Next tier start sets the previous end.</p>
    @foreach($tiers->take(3) as $index => $tier)
        <div class="grid grid-cols-2 gap-4">
            <div>
                <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Tier {{ $index + 1 }} from weeks</label>
                <input type="number" min="1" name="tier_cat[]" value="{{ $tier['weeks_from'] ?? ($tier->weeks_from ?? '') }}" class="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white">
            </div>
            <div>
                <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Value (% or flat)</label>
                <input type="number" step="0.01" min="0" name="tier_value[]" value="{{ $tier['value'] ?? ($tier->value ?? '') }}" class="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white">
            </div>
        </div>
    @endforeach
</div>
