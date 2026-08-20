<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\StudentSource;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\View\View;

class StudentSourceController extends Controller
{
    public function index(): View
    {
        $sources = StudentSource::query()
            ->orderBy('sort_order')
            ->orderBy('name')
            ->paginate(25);

        return view('admin.student-sources.index', compact('sources'));
    }

    public function create(): View
    {
        return view('admin.student-sources.create');
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->validated($request);
        StudentSource::query()->create($data);

        return redirect()->route('admin.student-sources.index')
            ->with('success', 'Student source created.');
    }

    public function edit(StudentSource $studentSource): View
    {
        return view('admin.student-sources.edit', ['source' => $studentSource]);
    }

    public function update(Request $request, StudentSource $studentSource): RedirectResponse
    {
        $data = $this->validated($request, $studentSource->id);
        $studentSource->update($data);

        return redirect()->route('admin.student-sources.index')
            ->with('success', 'Student source updated.');
    }

    /** @return array<string, mixed> */
    private function validated(Request $request, ?int $ignoreId = null): array
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:64', Rule::unique('student_sources', 'code')->ignore($ignoreId)],
            'name' => ['required', 'string', 'max:255'],
            'name_ar' => ['nullable', 'string', 'max:255'],
            'commission_percent' => ['required', 'numeric', 'min:0', 'max:100'],
            'category' => ['required', 'in:organic,partner,staff'],
            'sort_order' => ['nullable', 'integer', 'min:0', 'max:9999'],
            'is_active' => ['nullable'],
            'is_selectable' => ['nullable'],
        ]);

        $data['is_active'] = $request->boolean('is_active');
        $data['is_selectable'] = $request->boolean('is_selectable');
        $data['sort_order'] = (int) ($data['sort_order'] ?? 0);

        return $data;
    }
}
