<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreCourseRequest;
use App\Http\Requests\Admin\UpdateCourseRequest;
use App\Http\Resources\CourseResource;
use App\Models\Course;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class CourseController extends Controller
{
    // عرض قائمة المواد الدراسية مع المعلم المسؤول وعدد الطلاب المسجلين
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = Course::with('teacher')->withCount('students');

        // البحث برمز المادة أو اسم المادة
        if ($request->filled('search')) {
            $search = $request->input('search');
            $query->where(function ($q) use ($search): void {
                $q->where('course_code', 'like', "%{$search}%")
                    ->orWhere('course_name', 'like', "%{$search}%");
            });
        }

        // فلترة المواد حسب المعلم إذا تم تحديد teacher_id
        if ($request->filled('teacher_id')) {
            $query->where('teacher_id', $request->integer('teacher_id'));
        }

        $courses = $query->latest()->paginate(10);

        return CourseResource::collection($courses);
    }

    // إضافة مادة دراسية جديدة
    public function store(StoreCourseRequest $request): JsonResponse
    {
        $course = Course::create($request->validated());

        return response()->json([
            'message' => 'Course created successfully.',
            'data' => new CourseResource($course->load('teacher')),
        ], 201);
    }

    // عرض تفاصيل مادة محددة مع المعلم والجدول الدراسي وعدد الطلاب
    public function show(Course $course): JsonResponse
    {
        $course->load(['teacher', 'schedules'])->loadCount('students');

        return response()->json([
            'data' => new CourseResource($course),
        ], 200);
    }

    // تعديل بيانات المادة الدراسية
    public function update(UpdateCourseRequest $request, Course $course): JsonResponse
    {
        $course->update($request->validated());

        return response()->json([
            'message' => 'Course updated successfully.',
            'data' => new CourseResource($course->fresh(['teacher'])),
        ], 200);
    }

    // تكليف أو تغيير المعلم المسؤول عن المادة الدراسية
    public function assignTeacher(Request $request, Course $course): JsonResponse
    {
        // السماح بقيمة null لإلغاء تكليف المعلم الحالي، أو التأكد من وجود المعلم الجديد
        $validated = $request->validate([
            'teacher_id' => ['nullable', 'integer', 'exists:teachers,id'],
        ]);

        $course->update([
            'teacher_id' => $validated['teacher_id'] ?? null,
        ]);

        return response()->json([
            'message' => 'Teacher assigned to course successfully.',
            'data' => new CourseResource($course->fresh(['teacher'])),
        ], 200);
    }

    // حذف مادة دراسية من النظام
    public function destroy(Course $course): JsonResponse
    {
        $course->delete();

        return response()->json([
            'message' => 'Course deleted successfully.',
        ], 200);
    }
}
