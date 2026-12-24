<?php

namespace App\Http\Controllers\Api\Teacher;

use App\Http\Controllers\Controller;
use App\Http\Requests\Teacher\StoreAttendanceRequest;
use App\Models\Attendance;
use App\Models\Course;
use App\Models\Enrollment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AttendanceController extends Controller
{
    // جلب كشف طلاب المادة مع حالة حضورهم لتاريخ محدد (الافتراضي اليوم)
    public function index(Request $request, Course $course): JsonResponse
    {
        $teacher = $request->user()->teacher;

        // التأكد من أن المعلم الحالي هو المسؤول عن تدريس المادة
        if (! $teacher || $course->teacher_id !== $teacher->id) {
            return response()->json([
                'message' => 'Forbidden. You are not assigned to this course.',
            ], 403);
        }

        $date = $request->input('date', now()->toDateString());

        $students = Enrollment::with('student:id,name,email')
            ->where('course_id', $course->id)
            ->get()
            ->unique('student_id')
            ->values();

        // جلب سجلات الحضور المحفوظة لهذا التاريخ وفهرستها برقم الطالب
        $existing = Attendance::where('course_id', $course->id)
            ->whereDate('attendance_date', $date)
            ->get()
            ->keyBy('student_id');

        $records = $students->map(function (Enrollment $enrollment) use ($existing): array {
            $attendance = $existing->get($enrollment->student_id);

            return [
                'student_id' => $enrollment->student_id,
                'name' => $enrollment->student?->name,
                'email' => $enrollment->student?->email,
                'status' => $attendance?->status ?? 'present',
                'notes' => $attendance?->notes ?? '',
                'recorded' => (bool) $attendance,
            ];
        });

        return response()->json([
            'course' => [
                'id' => $course->id,
                'course_code' => $course->course_code,
                'course_name' => $course->course_name,
            ],
            'date' => $date,
            'data' => $records,
        ], 200);
    }

    // حفظ أو تحديث كشف الحضور والغياب لجميع طلاب المادة في تاريخ محدد داخل Transaction
    public function store(StoreAttendanceRequest $request, Course $course): JsonResponse
    {
        $teacher = $request->user()->teacher;

        if (! $teacher || $course->teacher_id !== $teacher->id) {
            return response()->json([
                'message' => 'Forbidden. You are not assigned to this course.',
            ], 403);
        }

        $validated = $request->validated();
        $date = $validated['attendance_date'];

        // التأكد من أخذ حضور الطلاب المسجلين فعلياً في المادة فقط
        $enrolledIds = Enrollment::where('course_id', $course->id)
            ->pluck('student_id')
            ->unique()
            ->all();

        $savedCount = 0;

        DB::transaction(function () use ($validated, $course, $teacher, $date, $enrolledIds, &$savedCount): void {
            foreach ($validated['records'] as $row) {
                if (! in_array($row['student_id'], $enrolledIds, true)) {
                    continue;
                }

                Attendance::updateOrCreate(
                    [
                        'student_id' => $row['student_id'],
                        'course_id' => $course->id,
                        'attendance_date' => $date,
                    ],
                    [
                        'teacher_id' => $teacher->id,
                        'status' => $row['status'],
                        'notes' => $row['notes'] ?? null,
                    ]
                );

                $savedCount++;
            }
        });

        return response()->json([
            'message' => 'Attendance saved successfully.',
            'saved_count' => $savedCount,
        ], 200);
    }
}
