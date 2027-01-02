<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreEnrollmentRequest;
use App\Http\Resources\EnrollmentResource;
use App\Models\Course;
use App\Models\CourseSchedule;
use App\Models\Enrollment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * إدارة تسجيل الطلاب في المواد الدراسية والتحقق من تعارض الجدول.
 * برمجة وتطوير الباك إند: شهد صباح (Shahd Sabbah)
 */
class EnrollmentController extends Controller
{
    // عرض سجلات تسجيل الطلاب في المواد مع دعم الفلترة والبحث والترقيم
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

        // دعم البحث باسم الطالب أو بريده الإلكتروني أو رمز/اسم المادة
        if ($request->filled('search')) {
            $search = $request->input('search');
            $query->where(function ($q) use ($search): void {
                $q->whereHas('student', function ($sq) use ($search): void {
                    $sq->where('name', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%");
                })->orWhereHas('course', function ($cq) use ($search): void {
                    $cq->where('course_code', 'like', "%{$search}%")
                        ->orWhere('course_name', 'like', "%{$search}%");
                });
            });
        }

        $perPage = min(max($request->integer('per_page', 15), 1), 500);
        $enrollments = $query->latest()->paginate($perPage);

        return EnrollmentResource::collection($enrollments);
    }

    // تسجيل طالب في مادة واحدة أو عدة مواد دفعة واحدة مع التحقق من حالة المواد وتعارض الجدول
    public function store(StoreEnrollmentRequest $request): JsonResponse
    {
        $validated = $request->validated();

        // حالة التسجيل الجماعي لعدة مواد دفعة واحدة (course_ids)
        if (! empty($validated['course_ids'])) {
            $courseIds = $validated['course_ids'];
            $courses = Course::whereIn('id', $courseIds)->get();

            // منع تسجيل الطلاب الجدد في أي مادة معطلة
            $disabledCourses = $courses->where('status', '!=', 'active');
            if ($disabledCourses->isNotEmpty()) {
                $codes = $disabledCourses->pluck('course_code')->implode(', ');

                return response()->json([
                    'message' => "Cannot enroll students in disabled course(s): {$codes}.",
                ], 422);
            }

            $existingCourseIds = Enrollment::where('student_id', $validated['student_id'])
                ->where('semester', $validated['semester'])
                ->where('academic_year', $validated['academic_year'])
                ->whereIn('course_id', $courseIds)
                ->pluck('course_id')
                ->all();

            $newCourseIds = array_values(array_diff($courseIds, $existingCourseIds));

            if (empty($newCourseIds)) {
                return response()->json([
                    'message' => 'Student is already enrolled in all selected courses for this semester and academic year.',
                ], 422);
            }

            // فحص تعارض مواعيد المواد الجديدة مع جدول الطالب الحالي أو مع بعضها البعض
            $conflictMessage = $this->findStudentScheduleConflict(
                (int) $validated['student_id'],
                $newCourseIds,
                $validated['semester'],
                $validated['academic_year']
            );

            if ($conflictMessage !== null) {
                return response()->json([
                    'message' => $conflictMessage,
                ], 422);
            }

            $created = DB::transaction(function () use ($newCourseIds, $validated) {
                $records = [];
                foreach ($newCourseIds as $courseId) {
                    $enrollment = Enrollment::create([
                        'student_id' => $validated['student_id'],
                        'course_id' => $courseId,
                        'semester' => $validated['semester'],
                        'academic_year' => $validated['academic_year'],
                    ]);
                    // تحميل العلاقات مباشرة على كل سجل لتجنب استدعاء load على Support\Collection
                    $records[] = $enrollment->load(['student', 'course']);
                }

                return collect($records);
            });

            $skippedCount = count($existingCourseIds);
            $enrolledCount = $created->count();
            $courseWord = $enrolledCount === 1 ? 'course' : 'courses';
            $skippedWord = $skippedCount === 1 ? 'course was' : 'courses were';

            return response()->json([
                'message' => $skippedCount > 0
                    ? "Student enrolled in {$enrolledCount} {$courseWord}. {$skippedCount} already enrolled {$skippedWord} skipped."
                    : "Student enrolled in {$enrolledCount} {$courseWord} successfully.",
                'enrolled_count' => $enrolledCount,
                'skipped_count' => $skippedCount,
                'data' => EnrollmentResource::collection($created),
            ], 201);
        }

        // حالة التسجيل في مادة واحدة (course_id)
        $course = Course::findOrFail($validated['course_id']);
        if ($course->status !== 'active') {
            return response()->json([
                'message' => 'Cannot enroll students in a disabled course.',
            ], 422);
        }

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

        // فحص تعارض مواعيد المادة الجديدة مع جدول الطالب لنفس الفصل والسنة
        $conflictMessage = $this->findStudentScheduleConflict(
            (int) $validated['student_id'],
            [(int) $validated['course_id']],
            $validated['semester'],
            $validated['academic_year']
        );

        if ($conflictMessage !== null) {
            return response()->json([
                'message' => $conflictMessage,
            ], 422);
        }

        $enrollment = Enrollment::create([
            'student_id' => $validated['student_id'],
            'course_id' => $validated['course_id'],
            'semester' => $validated['semester'],
            'academic_year' => $validated['academic_year'],
        ]);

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

    // فحص تداخل الأوقات بين المواد الجديدة وجدول الطالب الحالي في نفس الفصل والسنة
    private function findStudentScheduleConflict(
        int $studentId,
        array $newCourseIds,
        string $semester,
        string $academicYear
    ): ?string {
        $existingCourseIds = Enrollment::where('student_id', $studentId)
            ->where('semester', $semester)
            ->where('academic_year', $academicYear)
            ->pluck('course_id')
            ->all();

        $existingSlots = empty($existingCourseIds)
            ? collect()
            : CourseSchedule::with('course:id,course_code,course_name')
                ->whereIn('course_id', $existingCourseIds)
                ->get();

        $newSlots = CourseSchedule::with('course:id,course_code,course_name')
            ->whereIn('course_id', $newCourseIds)
            ->get();

        // 1. مقارنة كل موعد جديد مع مواعيد الطالب المسجل فيها مسبقاً
        foreach ($newSlots as $newSlot) {
            $conflict = $this->findOverlappingSlot($newSlot, $existingSlots);
            if ($conflict) {
                return sprintf(
                    'Student schedule conflict: %s overlaps with %s on %s (%s - %s).',
                    $newSlot->course?->course_code ?? 'Selected course',
                    $conflict->course?->course_code ?? 'an enrolled course',
                    $newSlot->day_of_week,
                    substr($conflict->start_time, 0, 5),
                    substr($conflict->end_time, 0, 5)
                );
            }
        }

        // 2. مقارنة المواد الجديدة مع بعضها البعض أثناء التسجيل الجماعي
        $count = $newSlots->count();
        for ($i = 0; $i < $count; $i++) {
            for ($j = $i + 1; $j < $count; $j++) {
                $slotA = $newSlots[$i];
                $slotB = $newSlots[$j];
                if (
                    $slotA->course_id !== $slotB->course_id &&
                    $this->slotsOverlap($slotA, $slotB)
                ) {
                    return sprintf(
                        'Student schedule conflict: %s overlaps with %s on %s (%s - %s).',
                        $slotA->course?->course_code ?? 'Course A',
                        $slotB->course?->course_code ?? 'Course B',
                        $slotA->day_of_week,
                        substr($slotB->start_time, 0, 5),
                        substr($slotB->end_time, 0, 5)
                    );
                }
            }
        }

        return null;
    }

    private function findOverlappingSlot(CourseSchedule $target, Collection $candidates): ?CourseSchedule
    {
        foreach ($candidates as $candidate) {
            if ($this->slotsOverlap($target, $candidate)) {
                return $candidate;
            }
        }

        return null;
    }

    // شرط التداخل الزمني في نفس اليوم: بداية الأول قبل نهاية الثاني ونهايته بعد بداية الثاني
    private function slotsOverlap(CourseSchedule $a, CourseSchedule $b): bool
    {
        if ($a->day_of_week !== $b->day_of_week) {
            return false;
        }

        return $a->start_time < $b->end_time && $a->end_time > $b->start_time;
    }
}
