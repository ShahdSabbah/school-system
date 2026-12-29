<?php

namespace App\Http\Controllers\Api\Teacher;

use App\Http\Controllers\Controller;
use App\Http\Resources\CourseResource;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Grade;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/**
 * عرض المواد المسندة للمعلم وقوائم الطلاب مع التحقق من الملكية.
 * برمجة وتطوير الباك إند: شهد صباح (Shahd Sabbah)
 */
class CourseController extends Controller
{
    // عرض المواد الدراسية المكلف بتدريسها المعلم الحالي فقط
    public function myCourses(Request $request): AnonymousResourceCollection|JsonResponse
    {
        $teacher = $request->user()->teacher;

        if (! $teacher) {
            return response()->json([
                'message' => 'Teacher profile not found.',
            ], 404);
        }

        // جلب مواد المعلم مع جدول الحصص وعدد الطلاب المسجلين في كل مادة
        $courses = $teacher->courses()
            ->with('schedules')
            ->withCount('students')
            ->get();

        return CourseResource::collection($courses);
    }

    // عرض قائمة الطلاب المسجلين في مادة محددة يدرّسها المعلم الحالي مع علاماتهم
    public function courseStudents(Request $request, Course $course): JsonResponse
    {
        $teacher = $request->user()->teacher;

        // التحقق من الملكية (منع المعلم من الاطلاع على طلاب مادة لا يدرسها)
        if (! $teacher || $course->teacher_id !== $teacher->id) {
            return response()->json([
                'message' => 'Forbidden. You are not assigned to this course.',
            ], 403);
        }

        // جلب تسجيلات الطلاب في هذه المادة مع بيانات كل طالب
        $enrollments = Enrollment::with('student:id,name,email,phone,academic_year')
            ->where('course_id', $course->id)
            ->get();

        // جلب العلامات المرصودة لهذه المادة وفهرستها برقم الطالب لسهولة الربط
        $grades = Grade::where('course_id', $course->id)
            ->get()
            ->keyBy(fn (Grade $grade): string => "{$grade->student_id}_{$grade->semester}_{$grade->academic_year}");

        // دمج بيانات كل طالب مع علامته الحالية في نفس الصف لتسهيل عرضها في React
        $students = $enrollments->map(function (Enrollment $enrollment) use ($grades): array {
            $key = "{$enrollment->student_id}_{$enrollment->semester}_{$enrollment->academic_year}";
            $grade = $grades->get($key);

            return [
                'student_id' => $enrollment->student_id,
                'name' => $enrollment->student?->name,
                'email' => $enrollment->student?->email,
                'phone' => $enrollment->student?->phone,
                'student_academic_year' => $enrollment->student?->academic_year,
                'semester' => $enrollment->semester,
                'academic_year' => $enrollment->academic_year,
                'grade' => $grade ? [
                    'id' => $grade->id,
                    'midterm' => $grade->midterm,
                    'practical' => $grade->practical,
                    'final' => $grade->final,
                    'total' => $grade->total,
                ] : null,
            ];
        });

        return response()->json([
            'course' => [
                'id' => $course->id,
                'course_code' => $course->course_code,
                'course_name' => $course->course_name,
            ],
            'data' => $students,
        ], 200);
    }
}
