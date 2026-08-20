<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\LanguageSchool;
use App\Models\LanguageSchoolAccommodation;
use App\Models\LanguageSchoolAccommodationPromotion;
use App\Models\LanguageSchoolBranch;
use App\Support\WeekTierPromotion;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\View\View;

class LanguageSchoolAccommodationPromotionController extends Controller
{
    public function index(Request $request): View
    {
        $query = LanguageSchoolAccommodationPromotion::with([
            'accommodation.branch.school',
            'accommodation.branch.city',
            'tiers',
        ]);

        if ($request->filled('search')) {
            $search = $request->string('search')->toString();
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhereHas('accommodation', function ($acc) use ($search) {
                        $acc->where('name', 'like', "%{$search}%")
                            ->orWhere('name_ar', 'like', "%{$search}%");
                    })
                    ->orWhereHas('accommodation.branch.school', function ($school) use ($search) {
                        $school->where('name_en', 'like', "%{$search}%");
                    });
            });
        }

        if ($request->filled('school_id')) {
            $query->whereHas('accommodation.branch', fn ($branch) => $branch->where('school_id', $request->integer('school_id')));
        }

        if ($request->filled('branch_id')) {
            $query->whereHas('accommodation', fn ($acc) => $acc->where('branch_id', $request->integer('branch_id')));
        }

        if ($request->filled('discount_type')) {
            $query->where('discount_type', $request->string('discount_type')->toString());
        }

        if ($request->filled('is_active')) {
            $query->where('is_active', $request->boolean('is_active'));
        }

        $promotions = $query->latest()->paginate(20)->withQueryString();
        $schools = LanguageSchool::orderBy('name_en')->get(['id', 'name_en']);
        $branches = LanguageSchoolBranch::with('school:id,name_en', 'city:id,name')
            ->when($request->filled('school_id'), fn ($q) => $q->where('school_id', $request->integer('school_id')))
            ->orderBy('id')
            ->get();

        return view('admin.language-school-accommodation-promotions.index', compact('promotions', 'schools', 'branches'));
    }

    public function create(): View
    {
        $accommodations = LanguageSchoolAccommodation::with(['branch.school', 'branch.city'])
            ->orderBy('name')
            ->get();

        return view('admin.language-school-accommodation-promotions.create', compact('accommodations'));
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->validated($request);
        $tiers = $this->tiersFromRequest($request);

        $promo = LanguageSchoolAccommodationPromotion::create($data);
        foreach ($tiers as $tier) {
            $promo->tiers()->create($tier);
        }

        return redirect()->route('admin.language-school-accommodation-promotions.index')
            ->with('success', 'Accommodation promotion created.');
    }

    public function edit(LanguageSchoolAccommodationPromotion $promotion): View
    {
        $promotion->load('tiers');
        $accommodations = LanguageSchoolAccommodation::with(['branch.school', 'branch.city'])
            ->orderBy('name')
            ->get();

        return view('admin.language-school-accommodation-promotions.edit', [
            'promotion' => $promotion,
            'accommodations' => $accommodations,
        ]);
    }

    public function update(Request $request, LanguageSchoolAccommodationPromotion $promotion): RedirectResponse
    {
        $data = $this->validated($request);
        $tiers = $this->tiersFromRequest($request);

        $promotion->update($data);
        $promotion->tiers()->delete();
        foreach ($tiers as $tier) {
            $promotion->tiers()->create($tier);
        }

        return redirect()->route('admin.language-school-accommodation-promotions.index')
            ->with('success', 'Accommodation promotion updated.');
    }

    public function destroy(LanguageSchoolAccommodationPromotion $promotion): RedirectResponse
    {
        $promotion->delete();

        return redirect()->route('admin.language-school-accommodation-promotions.index')
            ->with('success', 'Accommodation promotion deleted.');
    }

    /**
     * @return array<string, mixed>
     */
    private function validated(Request $request): array
    {
        $data = $request->validate([
            'accommodation_id' => 'required|exists:language_school_accommodations,id',
            'name' => 'nullable|string|max:255',
            'promo_from' => 'nullable|date',
            'promo_to' => 'nullable|date|after_or_equal:promo_from',
            'discount_type' => 'required|in:percentage,flat',
            'is_active' => 'required|boolean',
            'tier_cat' => 'required|array|min:1',
            'tier_value' => 'required|array|min:1',
        ]);

        $data['is_active'] = (bool) $data['is_active'];

        return collect($data)->except(['tier_cat', 'tier_value'])->all();
    }

    /**
     * @return list<array{weeks_from:int, weeks_to:int|null, value:float, sort_order:int}>
     */
    private function tiersFromRequest(Request $request): array
    {
        $tiers = WeekTierPromotion::tiersFromCatsAndValues(
            $request->input('tier_cat', []),
            $request->input('tier_value', []),
        );

        if ($tiers === []) {
            abort(422, 'At least one week tier is required.');
        }

        return $tiers;
    }
}
