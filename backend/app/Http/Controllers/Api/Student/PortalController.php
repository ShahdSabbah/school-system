<?php

namespace App\Http\Controllers\Api\Student;

use App\Http\Controllers\Controller;
use App\Http\Resources\MaterialResource;
use App\Http\Resources\StudentResource;
use App\Models\Course;
use App\Models\CourseMaterial;
use App\Models\CourseSchedule;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * بوابة الطالب لعرض المواد والعلامات والجدول والحضور وتحميل المذكرات.
 * برمجة وتطوير الباك إند: شهد صباح (Shahd Sabbah)
 */
class PortalController extends Controller
{
    // عرض الملف الشخصي والبيانات الأكاديمية للطالب الحالي
    public function profile(Request $request): JsonResponse
    {
        $student = $request->user()->student;

        if (! $student) {
            return response()->json([
                'message' => 'Student profile not found.',
            ], 404);
        }

        $student->load('user')->loadCount('courses');

        return response()->json([
            'data' => new StudentResource($student),
        ], 200);
    }

    // عرض قائمة المواد الدراسية المسجل بها الطالب مع اسم المعلم
    public function myCourses(Request $request): JsonResponse
    {
        $student = $request->user()->student;

        if (! $student) {
            return response()->json([
                'message' => 'Student profile not found.',
            ], 404);
        }

        // جلب المواد المسجلة للطالب مع بيانات المعلم وبيانات الفصل من جدول enrollments
        $courses = $student->courses()
            ->with('teacher:id,name,email,specialization')
            ->get()
            ->map(fn (Course $course): array => [
                'id' => $course->id,
                'course_code' => $course->course_code,
                'course_name' => $course->course_name,
                'description' => $course->description,
                'credit_hours' => $course->credit_hours,
                'status' => $course->status ?? 'active',
                'teacher' => $course->teacher ? [
                    'id' => $course->teacher->id,
                    'name' => $course->teacher->name,
                    'email' => $course->teacher->email,
                    'specialization' => $course->teacher->specialization,
                ] : null,
                'semester' => $course->pivot->semester,
                'academic_year' => $course->pivot->academic_year,
            ]);

        return response()->json([
            'data' => $courses,
        ], 200);
    }

    // عرض كشف علامات الطالب مع حساب المعدل العام تلقائياً
    public function myGrades(Request $request): JsonResponse
    {
        $student = $request->user()->student;

        if (! $student) {
            return response()->json([
                'message' => 'Student profile not found.',
            ], 404);
        }

        $query = $student->grades()
            ->with(['course:id,course_code,course_name,credit_hours', 'teacher:id,name']);

        // إتاحة الفلترة حسب الفصل أو السنة الدراسية إذا طلب الطالب ذلك
        if ($request->filled('semester')) {
            $query->where('semester', $request->input('semester'));
        }

        if ($request->filled('academic_year')) {
            $query->where('academic_year', $request->input('academic_year'));
        }

        $grades = $query->latest()->get();

        // حساب المعدل العام من العلامات التي تحتوي على مجموع مرصود فقط
        $totals = $grades->whereNotNull('total')->pluck('total');
        $average = $totals->isNotEmpty() ? round((float) $totals->avg(), 2) : null;

        // جلب قائمة السنوات الدراسية التي يملك فيها الطالب علامات لملء فلتر السنة تلقائياً
        $availableYears = $student->grades()
            ->select('academic_year')
            ->distinct()
            ->orderByDesc('academic_year')
            ->pluck('academic_year')
            ->values();

        return response()->json([
            'average' => $average,
            'available_years' => $availableYears,
            'data' => $grades,
        ], 200);
    }

    // عرض الجدول الدراسي الأسبوعي للمواد المسجل بها الطالب فقط
    public function schedule(Request $request): JsonResponse
    {
        $student = $request->user()->student;

        if (! $student) {
            return response()->json([
                'message' => 'Student profile not found.',
            ], 404);
        }

        // جلب أرقام المواد المسجل بها الطالب فقط
        $courseIds = $student->enrollments()->pluck('course_id')->unique();

        // جلب مواعيد الحصص وترتيبها حسب أيام الأسبوع باستخدام CASE القياسية ثم وقت البداية
        $schedules = CourseSchedule::with(['course:id,course_code,course_name,teacher_id', 'course.teacher:id,name'])
            ->whereIn('course_id', $courseIds)
            ->orderByRaw("CASE day_of_week WHEN 'Saturday' THEN 1 WHEN 'Sunday' THEN 2 WHEN 'Monday' THEN 3 WHEN 'Tuesday' THEN 4 WHEN 'Wednesday' THEN 5 WHEN 'Thursday' THEN 6 ELSE 7 END")
            ->orderBy('start_time')
            ->get();

        return response()->json([
            'data' => $schedules,
        ], 200);
    }

    // عرض المذكرات التعليمية لمادة مسجل بها الطالب فقط
    public function courseMaterials(Request $request, Course $course): AnonymousResourceCollection|JsonResponse
    {
        $student = $request->user()->student;

        // التأكد من أن الطالب مسجل فعلياً في المادة قبل عرض ملفاتها
        $isEnrolled = $student && $student->enrollments()->where('course_id', $course->id)->exists();

        if (! $isEnrolled) {
            return response()->json([
                'message' => 'Forbidden. You are not enrolled in this course.',
            ], 403);
        }

        $materials = $course->materials()->latest()->get();

        return MaterialResource::collection($materials);
    }

    // تحميل ملف تعليمي بشكل آمن بعد التحقق من تسجيل الطالب في المادة
    public function downloadMaterial(Request $request, CourseMaterial $material): StreamedResponse|JsonResponse
    {
        $student = $request->user()->student;

        // منع تحميل أي ملف لمادة غير مسجل بها الطالب
        $isEnrolled = $student && $student->enrollments()->where('course_id', $material->course_id)->exists();

        if (! $isEnrolled) {
            return response()->json([
                'message' => 'Forbidden. You are not enrolled in this course.',
            ], 403);
        }

        // التأكد من وجود الملف الفعلي على قرص السيرفر قبل بدء التحميل
        if (! $material->file_path || ! Storage::disk('public')->exists($material->file_path)) {
            return response()->json([
                'message' => 'File not found on server.',
            ], 404);
        }

        // إرجاع الملف مع اسمه الأصلي النظيف بدلاً من الاسم العشوائي المخزن
        return Storage::disk('public')->download($material->file_path, $material->file_name);
    }

    // عرض سجل حضور وغياب الطالب الحالي مع حساب نسبة الحضور
    public function myAttendance(Request $request): JsonResponse
    {
        $student = $request->user()->student;

        if (! $student) {
            return response()->json([
                'message' => 'Student profile not found.',
            ], 404);
        }

        $query = $student->attendances()
            ->with('course:id,course_code,course_name');

        if ($request->filled('course_id')) {
            $query->where('course_id', $request->integer('course_id'));
        }

        $records = $query->orderByDesc('attendance_date')->get();

        $total = $records->count();
        $present = $records->where('status', 'present')->count();
        $absent = $records->where('status', 'absent')->count();
        $late = $records->where('status', 'late')->count();
        // احتساب الحضور والمتأخر كحضور عند حساب النسبة المئوية
        $rate = $total > 0 ? round((($present + $late) / $total) * 100, 2) : 100;

        return response()->json([
            'summary' => [
                'total_sessions' => $total,
                'present_count' => $present,
                'absent_count' => $absent,
                'late_count' => $late,
                'attendance_rate' => $rate,
            ],
            'data' => $records,
        ], 200);
    }
}
