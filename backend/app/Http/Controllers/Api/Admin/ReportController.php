<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Attendance;
use App\Models\Course;
use App\Models\CourseMaterial;
use App\Models\Enrollment;
use App\Models\Grade;
use App\Models\Student;
use App\Models\Teacher;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportController extends Controller
{
    // إرجاع ملخص الإحصائيات العامة وبيانات الرسوم البيانية للوحة تحكم المدير
    public function summary(): JsonResponse
    {
        $totalStudents = Student::count();
        $activeStudents = Student::whereHas('user', fn ($q) => $q->where('is_active', true))->count();
        $totalTeachers = Teacher::count();
        $totalCourses = Course::count();
        $totalEnrollments = Enrollment::count();
        $totalMaterials = CourseMaterial::count();

        // حساب متوسط العلامات ونسبة النجاح والرسوب للعلامات المرصودة
        $gradedTotals = Grade::whereNotNull('total')->pluck('total')->map(fn ($v) => (float) $v);
        $gradedCount = $gradedTotals->count();
        $averageGrade = $gradedCount > 0 ? round($gradedTotals->avg(), 2) : 0;
        $passedCount = $gradedTotals->filter(fn (float $score) => $score >= 50)->count();
        $failedCount = $gradedCount - $passedCount;
        $passRate = $gradedCount > 0 ? round(($passedCount / $gradedCount) * 100, 2) : 0;

        // توزيع العلامات على فئات لعرضها في الرسم البياني
        $gradeDistribution = [
            ['range' => '90-100', 'count' => $gradedTotals->filter(fn (float $s) => $s >= 90)->count()],
            ['range' => '80-89', 'count' => $gradedTotals->filter(fn (float $s) => $s >= 80 && $s < 90)->count()],
            ['range' => '70-79', 'count' => $gradedTotals->filter(fn (float $s) => $s >= 70 && $s < 80)->count()],
            ['range' => '60-69', 'count' => $gradedTotals->filter(fn (float $s) => $s >= 60 && $s < 70)->count()],
            ['range' => '50-59', 'count' => $gradedTotals->filter(fn (float $s) => $s >= 50 && $s < 60)->count()],
            ['range' => '<50', 'count' => $gradedTotals->filter(fn (float $s) => $s < 50)->count()],
        ];

        // إحصائيات تفصيلية لكل مادة (عدد الطلاب المسجلين ومتوسط العلامات)
        $coursesBreakdown = Course::with('teacher:id,name')
            ->withCount('students')
            ->withAvg('grades', 'total')
            ->get()
            ->map(fn (Course $course): array => [
                'id' => $course->id,
                'course_code' => $course->course_code,
                'course_name' => $course->course_name,
                'teacher_name' => $course->teacher?->name,
                'students_count' => $course->students_count,
                'average_grade' => $course->grades_avg_total ? round((float) $course->grades_avg_total, 2) : null,
            ]);

        return response()->json([
            'data' => [
                'total_students' => $totalStudents,
                'active_students' => $activeStudents,
                'total_teachers' => $totalTeachers,
                'total_courses' => $totalCourses,
                'total_enrollments' => $totalEnrollments,
                'total_materials' => $totalMaterials,
                'average_grade' => $averageGrade,
                'pass_rate' => $passRate,
                'passed_count' => $passedCount,
                'failed_count' => $failedCount,
                'grade_distribution' => $gradeDistribution,
                'courses_breakdown' => $coursesBreakdown,
            ],
        ], 200);
    }

    // استخراج تقرير العلامات التفصيلي مع دعم الفلترة حسب المادة أو الفصل أو السنة
    public function gradesReport(Request $request): JsonResponse
    {
        $grades = $this->filteredGradesQuery($request)->latest()->get();

        return response()->json([
            'data' => $grades,
        ], 200);
    }

    // تصدير تقرير العلامات كملف CSV متوافق مع برنامج Excel ويدعم العربية (UTF-8 BOM)
    public function exportGradesCsv(Request $request): StreamedResponse
    {
        $grades = $this->filteredGradesQuery($request)->latest()->get();
        $filename = 'grades_report_' . now()->format('Y_m_d_His') . '.csv';

        return response()->streamDownload(function () use ($grades): void {
            $handle = fopen('php://output', 'w');

            // إضافة علامة UTF-8 BOM ليظهر النص العربي بشكل صحيح عند فتح الملف في Excel
            fwrite($handle, "\xEF\xBB\xBF");

            fputcsv($handle, [
                'Student Name',
                'Student Email',
                'Course Code',
                'Course Name',
                'Teacher',
                'Semester',
                'Academic Year',
                'Midterm',
                'Practical',
                'Final',
                'Total',
                'Result',
            ]);

            foreach ($grades as $grade) {
                $result = $grade->total !== null ? ($grade->total >= 50 ? 'Pass' : 'Fail') : '-';

                fputcsv($handle, [
                    $grade->student?->name,
                    $grade->student?->email,
                    $grade->course?->course_code,
                    $grade->course?->course_name,
                    $grade->teacher?->name ?? 'Unassigned',
                    $grade->semester,
                    $grade->academic_year,
                    $grade->midterm ?? '',
                    $grade->practical ?? '',
                    $grade->final ?? '',
                    $grade->total ?? '',
                    $result,
                ]);
            }

            fclose($handle);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    // بناء استعلام العلامات المفلتر لتجنب تكرار الكود بين العرض والتصدير
    private function filteredGradesQuery(Request $request)
    {
        $query = Grade::with([
            'student:id,name,email,academic_year',
            'course:id,course_code,course_name',
            'teacher:id,name',
        ]);

        if ($request->filled('course_id')) {
            $query->where('course_id', $request->integer('course_id'));
        }

        if ($request->filled('semester')) {
            $query->where('semester', $request->input('semester'));
        }

        if ($request->filled('academic_year')) {
            $query->where('academic_year', $request->input('academic_year'));
        }

        return $query;
    }

    // استخراج تقرير الحضور والغياب العام للمدير مع دعم الفلترة حسب المادة أو التاريخ
    public function attendanceReport(Request $request): JsonResponse
    {
        $query = Attendance::with([
            'student:id,name,email,academic_year',
            'course:id,course_code,course_name',
            'teacher:id,name',
        ]);

        if ($request->filled('course_id')) {
            $query->where('course_id', $request->integer('course_id'));
        }

        if ($request->filled('date')) {
            $query->whereDate('attendance_date', $request->input('date'));
        }

        if ($request->filled('status')) {
            $query->where('status', $request->input('status'));
        }

        $records = $query->orderByDesc('attendance_date')->get();

        $total = $records->count();
        $present = $records->where('status', 'present')->count();
        $absent = $records->where('status', 'absent')->count();
        $late = $records->where('status', 'late')->count();
        $rate = $total > 0 ? round((($present + $late) / $total) * 100, 2) : 0;

        return response()->json([
            'summary' => [
                'total_records' => $total,
                'present_count' => $present,
                'absent_count' => $absent,
                'late_count' => $late,
                'attendance_rate' => $rate,
            ],
            'data' => $records,
        ], 200);
    }
}
