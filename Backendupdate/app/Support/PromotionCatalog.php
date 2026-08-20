<?php

namespace App\Support;

use App\Models\LanguageSchoolAccommodation;
use App\Models\LanguageSchoolAccommodationPromotion;
use App\Models\LanguageSchoolBranchCoursePromotion;
use App\Models\LanguageSchoolCourse;

class PromotionCatalog
{
    public function branchCoursePromotionForCourse(?LanguageSchoolCourse $course): ?array
    {
        if (! $course?->branch_id) {
            return null;
        }

        return $this->branchCoursePromotionForBranchId((int) $course->branch_id);
    }

    public function branchCoursePromotionForBranchId(int $branchId): ?array
    {
        $promo = LanguageSchoolBranchCoursePromotion::query()
            ->active()
            ->currentlyValid()
            ->where('branch_id', $branchId)
            ->with('tiers')
            ->latest('id')
            ->first();

        return $promo?->toPricingPayload();
    }

    public function accommodationPromotionForId(?int $accommodationId): ?array
    {
        if (! $accommodationId) {
            return null;
        }

        $promo = LanguageSchoolAccommodationPromotion::query()
            ->active()
            ->currentlyValid()
            ->where('accommodation_id', $accommodationId)
            ->with('tiers')
            ->latest('id')
            ->first();

        if ($promo) {
            return $promo->toPricingPayload();
        }

        $accommodation = LanguageSchoolAccommodation::query()->find($accommodationId);

        return $this->accommodationPromotionForSiblingName($accommodation);
    }

    public function accommodationPromotionForModel(?LanguageSchoolAccommodation $accommodation): ?array
    {
        if (! $accommodation) {
            return null;
        }

        if ($accommodation->relationLoaded('promotions')) {
            $promo = $accommodation->promotions
                ->filter(fn (LanguageSchoolAccommodationPromotion $item) => $item->is_active)
                ->filter(function (LanguageSchoolAccommodationPromotion $item) {
                    $today = now()->toDateString();
                    $fromOk = ! $item->promo_from || $item->promo_from->toDateString() <= $today;
                    $toOk = ! $item->promo_to || $item->promo_to->toDateString() >= $today;

                    return $fromOk && $toOk;
                })
                ->sortByDesc('id')
                ->first();

            if ($promo) {
                if (! $promo->relationLoaded('tiers')) {
                    $promo->load('tiers');
                }

                return $promo->toPricingPayload();
            }
        }

        $direct = $this->accommodationPromotionForIdWithoutSiblingFallback((int) $accommodation->id);
        if ($direct) {
            return $direct;
        }

        return $this->accommodationPromotionForSiblingName($accommodation);
    }

    /**
     * Sheet/admin promos are often created against one "Homestay" row while the branch
     * has several Homestay options (room/bathroom variants). Reuse that promo for siblings.
     */
    private function accommodationPromotionForSiblingName(?LanguageSchoolAccommodation $accommodation): ?array
    {
        if (! $accommodation) {
            return null;
        }

        $branchId = (int) ($accommodation->branch_id ?? 0);
        $name = trim((string) ($accommodation->name ?? ''));
        if ($branchId <= 0 || $name === '') {
            return null;
        }

        $promo = LanguageSchoolAccommodationPromotion::query()
            ->active()
            ->currentlyValid()
            ->whereHas('accommodation', function ($query) use ($branchId, $name, $accommodation) {
                $query->where('branch_id', $branchId)
                    ->where(function ($inner) use ($name) {
                        $inner->where('name', $name)->orWhere('name_ar', $name);
                    })
                    ->when($accommodation->id, fn ($q) => $q->where('id', '!=', $accommodation->id));
            })
            ->with('tiers')
            ->latest('id')
            ->first();

        return $promo?->toPricingPayload();
    }

    private function accommodationPromotionForIdWithoutSiblingFallback(int $accommodationId): ?array
    {
        if ($accommodationId <= 0) {
            return null;
        }

        $promo = LanguageSchoolAccommodationPromotion::query()
            ->active()
            ->currentlyValid()
            ->where('accommodation_id', $accommodationId)
            ->with('tiers')
            ->latest('id')
            ->first();

        return $promo?->toPricingPayload();
    }

    /**
     * Catalog discounts payload for institute/booking APIs (branch-level).
     *
     * @return list<array<string, mixed>>
     */
    public function branchDiscountsPayload(int $branchId): array
    {
        $promo = $this->branchCoursePromotionForBranchId($branchId);
        if (! $promo) {
            return [];
        }

        return [[
            'branch_id' => $branchId,
            'promotion_id' => $promo['id'] ?? null,
            'name' => $promo['name'] ?? null,
            'discount_type' => $promo['discount_type'] ?? 'percentage',
            'tiers' => $promo['tiers'] ?? [],
            // Convenience: first/default display percent for listing UIs without weeks
            'discount_percentage' => $this->defaultDisplayPercent($promo),
        ]];
    }

    /**
     * @param  array<string, mixed>  $promo
     */
    public function defaultDisplayPercent(array $promo, int $defaultWeeks = 12): float
    {
        if (($promo['discount_type'] ?? 'percentage') !== 'percentage') {
            return 0.0;
        }

        $tier = WeekTierPromotion::pickTier($promo['tiers'] ?? [], $defaultWeeks);

        return (float) ($tier['value'] ?? 0);
    }
}
