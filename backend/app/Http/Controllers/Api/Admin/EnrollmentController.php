<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreEnrollmentRequest;
use App\Http\Resources\EnrollmentResource;
use App\Models\Enrollment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class EnrollmentController extends Controller
{
    // عرض سجلات تسجيل الطلاب في المواد مع دعم الفلترة
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = Enrollment::with(['student', 'course']);

        if ($request->filled('course_id')) {
            $query->where('course_id', $request->integer('course_id'));
        }

        if ($request->filled('student_id')) {
            $query->where('student_id', $request->integer('student_id'));
        }

        if ($request->filled('semester')) {
            $query->where('semester', $request->input('semester'));
        }

        if ($request->filled('academic_year')) {
            $query->where('academic_year', $request->input('academic_year'));
        }

        $enrollments = $query->latest()->paginate(15);

        return EnrollmentResource::collection($enrollments);
    }

    // تسجيل طالب في مادة دراسية مع التحقق من عدم التكرار قبل الإدخال
    public function store(StoreEnrollmentRequest $request): JsonResponse
    {
        $validated = $request->validated();

        // التحقق برمجياً من القيد المركب لإرجاع رسالة خطأ واضحة (422) بدل خطأ SQL
        $exists = Enrollment::where('student_id', $validated['student_id'])
            ->where('course_id', $validated['course_id'])
            ->where('semester', $validated['semester'])
            ->where('academic_year', $validated['academic_year'])
            ->exists();

        if ($exists) {
            return response()->json([
                'message' => 'Student is already enrolled in this course for the selected semester and academic year.',
            ], 422);
        }

        $enrollment = Enrollment::create($validated);

        return response()->json([
            'message' => 'Student enrolled successfully.',
            'data' => new EnrollmentResource($enrollment->load(['student', 'course'])),
        ], 201);
    }

    // إلغاء تسجيل طالب من مادة معينة
    public function destroy(Enrollment $enrollment): JsonResponse
    {
        $enrollment->delete();

        return response()->json([
            'message' => 'Enrollment removed successfully.',
        ], 200);
    }
}
