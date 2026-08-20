<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\LanguageSchool;
use App\Models\LanguageSchoolPickup;
use App\Models\LanguageSchoolBranch;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\View\View;

class LanguageSchoolPickupController extends Controller
{
    public function index(Request $request): View
    {
        $query = LanguageSchoolPickup::with(['branch.school', 'branch.city']);

        if ($request->filled('search')) {
            $search = $request->string('search')->toString();
            $query->where(function ($q) use ($search) {
                $q->where('pickup_location', 'like', "%{$search}%")
                    ->orWhere('pickup_location_ar', 'like', "%{$search}%")
                    ->orWhereHas('branch.school', function ($school) use ($search) {
                        $school->where('name_en', 'like', "%{$search}%")
                            ->orWhere('name_ar', 'like', "%{$search}%");
                    })
                    ->orWhereHas('branch.city', function ($city) use ($search) {
                        $city->where('name', 'like', "%{$search}%");
                    });
            });
        }

        if ($request->filled('school_id')) {
            $query->whereHas('branch', fn ($branch) => $branch->where('school_id', $request->integer('school_id')));
        }

        if ($request->filled('branch_id')) {
            $query->where('branch_id', $request->integer('branch_id'));
        }

        $pickups = $query->latest()->paginate(20)->withQueryString();
        $schools = LanguageSchool::orderBy('name_en')->get(['id', 'name_en']);
        $branches = LanguageSchoolBranch::with('school:id,name_en', 'city:id,name')
            ->when($request->filled('school_id'), fn ($q) => $q->where('school_id', $request->integer('school_id')))
            ->orderBy('id')
            ->get();

        return view('admin.language-school-pickups.index', compact('pickups', 'schools', 'branches'));
    }

    public function create(): View
    {
        $branches = LanguageSchoolBranch::with('school')->get();
        return view('admin.language-school-pickups.create', compact('branches'));
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'branch_id'       => 'required|exists:language_school_branches,id',
            'pickup_location'    => 'required|string|max:255',
            'pickup_location_ar' => 'nullable|string|max:255',
            'fee'                => 'required|numeric|min:0',
        ]);

        LanguageSchoolPickup::create($data);

        return redirect()->route('admin.language-school-pickups.index')
            ->with('success', 'Pickup location added successfully.');
    }

    public function edit(LanguageSchoolPickup $languageSchoolPickup): View
    {
        $branches = LanguageSchoolBranch::with('school')->get();
        return view('admin.language-school-pickups.edit', compact('languageSchoolPickup', 'branches'));
    }

    public function update(Request $request, LanguageSchoolPickup $languageSchoolPickup): RedirectResponse
    {
        $data = $request->validate([
            'branch_id'       => 'required|exists:language_school_branches,id',
            'pickup_location'    => 'required|string|max:255',
            'pickup_location_ar' => 'nullable|string|max:255',
            'fee'                => 'required|numeric|min:0',
        ]);

        $languageSchoolPickup->update($data);

        return redirect()->route('admin.language-school-pickups.index')
            ->with('success', 'Pickup location updated successfully.');
    }

    public function destroy(LanguageSchoolPickup $languageSchoolPickup): RedirectResponse
    {
        $languageSchoolPickup->delete();
        return redirect()->route('admin.language-school-pickups.index')
            ->with('success', 'Pickup location deleted.');
    }
}
