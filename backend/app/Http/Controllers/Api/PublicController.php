<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\Student;
use App\Models\Teacher;
use Illuminate\Http\JsonResponse;

/**
 * عرض الإحصائيات العامة والمواد الفعالة للصفحة الرئيسية.
 * برمجة وتطوير الباك إند: شهد صباح (Shahd Sabbah)
 */
class PublicController extends Controller
{
    // إرجاع بيانات عامة غير حساسة لعرضها في الصفحة الرئيسية للمدرسة قبل تسجيل الدخول
    public function overview(): JsonResponse
    {
        // عرض المواد الفعالة فقط في الصفحة الرئيسية كـمواد متاحة للطلاب الجدد
        $courses = Course::with('teacher:id,name,specialization')
            ->withCount('students')
            ->where('status', 'active')
            ->orderBy('course_code')
            ->get()
            ->map(fn (Course $course): array => [
                'id' => $course->id,
                'course_code' => $course->course_code,
                'course_name' => $course->course_name,
                'description' => $course->description,
                'credit_hours' => $course->credit_hours,
                'teacher_name' => $course->teacher?->name,
                'teacher_specialization' => $course->teacher?->specialization,
                'students_count' => $course->students_count,
            ]);

        return response()->json([
            'data' => [
                'stats' => [
                    'students_count' => Student::count(),
                    'teachers_count' => Teacher::count(),
                    'courses_count' => Course::where('status', 'active')->count(),
                ],
                'courses' => $courses,
            ],
        ], 200);
    }
}
