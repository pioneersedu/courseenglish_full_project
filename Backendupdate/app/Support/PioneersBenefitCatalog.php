<?php

namespace App\Support;

use App\Models\BookingAddonService;
use App\Models\Country;
use App\Models\LanguageSchoolBranch;
use App\Models\LanguageSchoolPioneersDiscount;
use Illuminate\Support\Collection;

class PioneersBenefitCatalog
{
    /** Benefit / addon codes available only for United Kingdom schools & branches. */
    public const UK_ONLY_CODES = ['evisa'];

    public function __construct(
        private readonly CourseEnglishApiSupport $support,
    ) {
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function pioneersTiersPayload(
        string $baseCurrency = 'GBP',
        Country|LanguageSchoolBranch|string|null $countryOrBranch = null,
    ): array {
        $baseCurrency = $this->normalizeCurrency($baseCurrency);

        $tiers = LanguageSchoolPioneersDiscount::query()
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('weeks')
            ->get()
            ->map(fn (LanguageSchoolPioneersDiscount $discount) => $this->tierToArray($discount, $baseCurrency))
            ->values()
            ->all();

        return $this->filterForCountry($tiers, $countryOrBranch);
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function optionalAddonServicesPayload(
        string $baseCurrency = 'GBP',
        Country|LanguageSchoolBranch|string|null $countryOrBranch = null,
    ): array {
        $baseCurrency = $this->normalizeCurrency($baseCurrency);

        $addons = BookingAddonService::query()
            ->where('is_active', true)
            ->where('show_on_institute_details', true)
            ->orderBy('sort_order')
            ->get()
            ->map(fn (BookingAddonService $service) => $this->addonToArray($service, $baseCurrency))
            ->values()
            ->all();

        return $this->filterForCountry($addons, $countryOrBranch);
    }

    /**
     * @return array<string, mixed>
     */
    public function tierToArray(LanguageSchoolPioneersDiscount $discount, string $baseCurrency = 'GBP'): array
    {
        $baseCurrency = $this->normalizeCurrency($baseCurrency);
        $amountPrices = $this->support->buildPriceMap($discount->discount_amount, $baseCurrency);

        return [
            'id' => $discount->id,
            'code' => $discount->code,
            'name' => $discount->name,
            'ar_name' => $discount->ar_name,
            'weeks' => $discount->weeks,
            'discount_amount' => (float) ($discount->discount_amount ?? 0),
            'discount_amount_prices' => $amountPrices,
            'discount_full_for' => $discount->discount_full_for,
            'benefit_type' => $discount->benefit_type ?? ($discount->discount_full_for ? 'fee_waiver' : 'cash_discount'),
            'is_repeatable' => (bool) $discount->is_repeatable,
            'linked_addon_code' => $discount->linked_addon_code,
            'sort_order' => (int) ($discount->sort_order ?? 0),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function addonToArray(BookingAddonService $service, string $baseCurrency = 'GBP'): array
    {
        $baseCurrency = $this->normalizeCurrency($baseCurrency);

        return [
            'id' => $service->id,
            'code' => $service->code,
            'name' => $service->name,
            'ar_name' => $service->ar_name,
            'description' => $service->description,
            'ar_description' => $service->ar_description,
            'price' => (float) $service->price,
            'price_prices' => $this->support->buildPriceMap($service->price, $baseCurrency),
            'sort_order' => (int) $service->sort_order,
        ];
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function addonServicesForPricing(
        string $baseCurrency = 'GBP',
        Country|LanguageSchoolBranch|string|null $countryOrBranch = null,
    ): array {
        $baseCurrency = $this->normalizeCurrency($baseCurrency);

        $addons = BookingAddonService::query()
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->get()
            ->map(fn (BookingAddonService $service) => $this->addonToArray($service, $baseCurrency))
            ->values()
            ->all();

        return $this->filterForCountry($addons, $countryOrBranch);
    }

    /**
     * Drop UK-only benefits (e.g. Free E-visa) when the school/branch is not in the UK.
     *
     * @param  list<array<string, mixed>>  $items
     * @return list<array<string, mixed>>
     */
    public function filterForCountry(
        array $items,
        Country|LanguageSchoolBranch|string|null $countryOrBranch = null,
    ): array {
        if ($this->isUnitedKingdom($countryOrBranch)) {
            return array_values($items);
        }

        return array_values(array_filter(
            $items,
            fn (array $item) => ! $this->isUkOnlyBenefit($item),
        ));
    }

    /**
     * @param  list<string>  $codes
     * @return list<string>
     */
    public function filterAddonCodesForCountry(
        array $codes,
        Country|LanguageSchoolBranch|string|null $countryOrBranch = null,
    ): array {
        if ($this->isUnitedKingdom($countryOrBranch)) {
            return array_values($codes);
        }

        $restricted = array_map('strtolower', self::UK_ONLY_CODES);

        return array_values(array_filter(
            $codes,
            fn ($code) => ! in_array(strtolower(trim((string) $code)), $restricted, true),
        ));
    }

    public function isUnitedKingdom(Country|LanguageSchoolBranch|string|null $countryOrBranch = null): bool
    {
        if ($countryOrBranch === null) {
            // Fail closed: hide UK-only benefits when country is unknown.
            return false;
        }

        if ($countryOrBranch instanceof LanguageSchoolBranch) {
            $countryOrBranch->loadMissing('city.country');
            $country = $countryOrBranch->city?->country;
            if (! $country) {
                return false;
            }

            return $this->isUnitedKingdom($country);
        }

        if ($countryOrBranch instanceof Country) {
            return $this->matchesUnitedKingdom(
                $countryOrBranch->country_code,
                $countryOrBranch->slug,
                $countryOrBranch->name,
            );
        }

        return $this->matchesUnitedKingdom((string) $countryOrBranch, null, null);
    }

    /**
     * @param  array<string, mixed>  $item
     */
    public function isUkOnlyBenefit(array $item): bool
    {
        $code = strtolower(trim((string) ($item['code'] ?? '')));
        $linked = strtolower(trim((string) ($item['linked_addon_code'] ?? '')));
        $restricted = array_map('strtolower', self::UK_ONLY_CODES);

        return in_array($code, $restricted, true) || in_array($linked, $restricted, true);
    }

    private function matchesUnitedKingdom(?string $code, ?string $slug, ?string $name): bool
    {
        $normalizedCode = strtoupper(trim((string) $code));
        if (in_array($normalizedCode, ['GB', 'UK'], true)) {
            return true;
        }

        $normalizedSlug = strtolower(trim((string) $slug));
        if (in_array($normalizedSlug, ['united-kingdom', 'uk', 'great-britain', 'britain'], true)) {
            return true;
        }

        $normalizedName = strtolower(trim((string) $name));
        if ($normalizedName === '' ) {
            return false;
        }

        return $normalizedName === 'uk'
            || str_contains($normalizedName, 'united kingdom')
            || str_contains($normalizedName, 'great britain');
    }

    private function normalizeCurrency(string $currency): string
    {
        return strtoupper(trim($currency ?: 'GBP'));
    }
}
