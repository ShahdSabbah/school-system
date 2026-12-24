<?php

namespace App\Http\Controllers\Api\Teacher;

use App\Http\Controllers\Controller;
use App\Http\Requests\Teacher\StoreGradeRequest;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Grade;
use Illuminate\Http\JsonResponse;

class GradeController extends Controller
{
    // رصد أو تحديث علامة طالب في مادة معينة
    public function storeOrUpdate(StoreGradeRequest $request): JsonResponse
    {
        $teacher = $request->user()->teacher;
        $validated = $request->validated();

        $course = Course::findOrFail($validated['course_id']);

        // التحقق من أن المعلم الحالي هو المسؤول فعلاً عن تدريس هذه المادة
        if (! $teacher || $course->teacher_id !== $teacher->id) {
            return response()->json([
                'message' => 'Forbidden. You are not assigned to teach this course.',
            ], 403);
        }

        // التحقق من أن الطالب مسجل فعلياً في المادة لهذا الفصل والسنة الدراسية
        $isEnrolled = Enrollment::where('student_id', $validated['student_id'])
            ->where('course_id', $validated['course_id'])
            ->where('semester', $validated['semester'])
            ->where('academic_year', $validated['academic_year'])
            ->exists();

        if (! $isEnrolled) {
            return response()->json([
                'message' => 'Student is not enrolled in this course for the specified semester and academic year.',
            ], 422);
        }

        // حساب المجموع تلقائياً إذا تم إدخال أي علامة، أو تركه فارغاً إذا لم ترصد علامات بعد
        $hasAnyScore = isset($validated['midterm']) || isset($validated['practical']) || isset($validated['final']);
        $total = $hasAnyScore
            ? round((float) ($validated['midterm'] ?? 0) + (float) ($validated['practical'] ?? 0) + (float) ($validated['final'] ?? 0), 2)
            : null;

        // استخدام updateOrCreate لمنع التكرار وتحديث العلامة بسلاسة حسب القيد المركب
        $grade = Grade::updateOrCreate(
            [
                'student_id' => $validated['student_id'],
                'course_id' => $validated['course_id'],
                'semester' => $validated['semester'],
                'academic_year' => $validated['academic_year'],
            ],
            [
                'teacher_id' => $teacher->id,
                'midterm' => $validated['midterm'] ?? null,
                'practical' => $validated['practical'] ?? null,
                'final' => $validated['final'] ?? null,
                'total' => $total,
            ]
        );

        return response()->json([
            'message' => 'Grade saved successfully.',
            'data' => $grade->load(['student:id,name', 'course:id,course_code,course_name']),
        ], 200);
    }
}
