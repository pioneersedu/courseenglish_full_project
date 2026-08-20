<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\LanguageSchool;
use App\Models\LanguageSchoolCourse;
use App\Models\LanguageSchoolBranch;
use App\Models\LanguageCourseCategory;
use App\Models\Tag;
use Illuminate\Support\Facades\DB;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\View\View;

class LanguageSchoolCourseController extends Controller
{
    public function index(Request $request): View
    {
        $query = LanguageSchoolCourse::with(['branch.school', 'branch.city', 'category', 'tags']);

        if ($request->filled('search')) {
            $search = $request->string('search')->toString();
            $query->where(function ($q) use ($search) {
                $q->where('course_name_from_school', 'like', "%{$search}%")
                    ->orWhere('course_name_from_school_ar', 'like', "%{$search}%")
                    ->orWhere('slug', 'like', "%{$search}%");
            });
        }

        if ($request->filled('school_id')) {
            $query->whereHas('branch', fn ($branch) => $branch->where('school_id', $request->integer('school_id')));
        }

        if ($request->filled('branch_id')) {
            $query->where('branch_id', $request->integer('branch_id'));
        }

        if ($request->filled('course_category_id')) {
            $query->where('course_category_id', $request->integer('course_category_id'));
        }

        if ($request->filled('is_active')) {
            $query->where('is_active', $request->string('is_active')->toString());
        }

        $courses = $query->latest()->paginate(20)->withQueryString();
        $schools = LanguageSchool::orderBy('name_en')->get(['id', 'name_en']);
        $branches = LanguageSchoolBranch::with('school:id,name_en', 'city:id,name')
            ->when($request->filled('school_id'), fn ($q) => $q->where('school_id', $request->integer('school_id')))
            ->orderBy('id')
            ->get();
        $categories = LanguageCourseCategory::orderBy('name_en')->get(['id', 'name_en']);

        return view('admin.language-school-courses.index', compact('courses', 'schools', 'branches', 'categories'));
    }

    public function create(): View
    {
        $branches = LanguageSchoolBranch::with('school')->get();
        $categories = LanguageCourseCategory::active()->get();
        $tags = Tag::query()->orderBy('name')->get();
        return view('admin.language-school-courses.create', compact('branches', 'categories', 'tags'));
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'branch_id'                     => 'required|exists:language_school_branches,id',
            'course_category_id'            => 'required|exists:language_course_categories,id',
            'course_name_from_school'       => 'required|string|max:255',
            'course_name_from_school_ar'    => 'nullable|string|max:255',
            'slug'                          => 'nullable|string|max:255',
            'hours_per_week'                => 'nullable|numeric|min:0',
            'lessons_per_week'              => 'nullable|integer|min:0',
            'min_level'                     => 'nullable|string|max:255',
            'min_age'                       => 'nullable|integer|min:0',
            'material_books_fee'            => 'required|numeric|min:0',
            'registration_admin_fee'        => 'required|numeric|min:0',
            'mandatory_additional_fee_name' => 'nullable|string|max:255',
            'mandatory_additional_fee'      => 'required|numeric|min:0',
            'mandatory_weekly_fee_name'     => 'nullable|string|max:255',
            'mandatory_weekly_fee'          => 'nullable|numeric|min:0',
            'weekly_start_date'             => 'nullable|date',
            'weekly_end_date'               => 'nullable|date|after_or_equal:weekly_start_date',
            'upto_max'                      => 'nullable|integer|min:0|max:65535',
            'week_category_1'               => 'nullable|integer',
            'weekly_fee_1'                  => 'nullable|numeric',
            'week_category_2'               => 'nullable|integer',
            'weekly_fee_2'                  => 'nullable|numeric',
            'week_category_3'               => 'nullable|integer',
            'weekly_fee_3'                  => 'nullable|numeric',
            'week_category_4'               => 'nullable|integer',
            'weekly_fee_4'                  => 'nullable|numeric',
            'week_category_5'               => 'nullable|integer',
            'weekly_fee_5'                  => 'nullable|numeric',
            'week_category_6'               => 'nullable|integer',
            'weekly_fee_6'                  => 'nullable|numeric',
            'week_category_7'               => 'nullable|integer',
            'weekly_fee_7'                  => 'nullable|numeric',
            'tags'                          => 'nullable|array',
            'tags.*'                        => 'integer|exists:tags,id',
            'is_active'                     => 'required|in:yes,no',
        ]);

        $data = $this->normalizeNullableCourseFields($data);

        if (!$request->filled('slug')) {
            $data['slug'] = Str::slug($data['course_name_from_school']);
        }

        DB::transaction(function () use ($data, $request): void {
            $course = LanguageSchoolCourse::create($data);
            $course->tags()->sync($request->input('tags', []));
        });

        return redirect()->route('admin.language-school-courses.index')
            ->with('success', 'Course created successfully.');
    }

    public function edit(LanguageSchoolCourse $languageSchoolCourse): View
    {
        $languageSchoolCourse->load('tags');
        $branches = LanguageSchoolBranch::with('school')->get();
        $categories = LanguageCourseCategory::all();
        $tags = Tag::query()->orderBy('name')->get();
        return view('admin.language-school-courses.edit', compact('languageSchoolCourse', 'branches', 'categories', 'tags'));
    }

    public function update(Request $request, LanguageSchoolCourse $languageSchoolCourse): RedirectResponse
    {
        $data = $request->validate([
            'branch_id'                     => 'required|exists:language_school_branches,id',
            'course_category_id'            => 'required|exists:language_course_categories,id',
            'course_name_from_school'       => 'required|string|max:255',
            'course_name_from_school_ar'    => 'nullable|string|max:255',
            'slug'                          => 'required|string|max:255',
            'hours_per_week'                => 'nullable|numeric|min:0',
            'lessons_per_week'              => 'nullable|integer|min:0',
            'min_level'                     => 'nullable|string|max:255',
            'min_age'                       => 'nullable|integer|min:0',
            'material_books_fee'            => 'required|numeric|min:0',
            'registration_admin_fee'        => 'required|numeric|min:0',
            'mandatory_additional_fee_name' => 'nullable|string|max:255',
            'mandatory_additional_fee'      => 'required|numeric|min:0',
            'mandatory_weekly_fee_name'     => 'nullable|string|max:255',
            'mandatory_weekly_fee'          => 'nullable|numeric|min:0',
            'weekly_start_date'             => 'nullable|date',
            'weekly_end_date'               => 'nullable|date|after_or_equal:weekly_start_date',
            'upto_max'                      => 'nullable|integer|min:0|max:65535',
            'week_category_1'               => 'nullable|integer',
            'weekly_fee_1'                  => 'nullable|numeric',
            'week_category_2'               => 'nullable|integer',
            'weekly_fee_2'                  => 'nullable|numeric',
            'week_category_3'               => 'nullable|integer',
            'weekly_fee_3'                  => 'nullable|numeric',
            'week_category_4'               => 'nullable|integer',
            'weekly_fee_4'                  => 'nullable|numeric',
            'week_category_5'               => 'nullable|integer',
            'weekly_fee_5'                  => 'nullable|numeric',
            'week_category_6'               => 'nullable|integer',
            'weekly_fee_6'                  => 'nullable|numeric',
            'week_category_7'               => 'nullable|integer',
            'weekly_fee_7'                  => 'nullable|numeric',
            'tags'                          => 'nullable|array',
            'tags.*'                        => 'integer|exists:tags,id',
            'is_active'                     => 'required|in:yes,no',
        ]);

        $data = $this->normalizeNullableCourseFields($data);

        DB::transaction(function () use ($data, $languageSchoolCourse, $request): void {
            $languageSchoolCourse->update($data);
            $languageSchoolCourse->tags()->sync($request->input('tags', []));
        });

        return redirect()->route('admin.language-school-courses.index')
            ->with('success', 'Course updated successfully.');
    }

    public function destroy(LanguageSchoolCourse $languageSchoolCourse): RedirectResponse
    {
        $languageSchoolCourse->delete();
        return redirect()->route('admin.language-school-courses.index')
            ->with('success', 'Course deleted.');
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function normalizeNullableCourseFields(array $data): array
    {
        foreach ([
            'mandatory_weekly_fee_name',
            'mandatory_weekly_fee',
            'weekly_start_date',
            'weekly_end_date',
            'upto_max',
        ] as $field) {
            if (! array_key_exists($field, $data) || $data[$field] === '') {
                $data[$field] = null;
            }
        }

        return $data;
    }
}
