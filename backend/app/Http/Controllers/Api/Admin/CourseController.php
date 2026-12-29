<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreCourseRequest;
use App\Http\Requests\Admin\UpdateCourseRequest;
use App\Http\Resources\CourseResource;
use App\Models\Course;
use App\Models\Notification;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;

/**
 * إدارة المواد الدراسية وتكليف المعلمين وتعطيل المواد المرتبطة بطلاب.
 * برمجة وتطوير الباك إند: شهد صباح (Shahd Sabbah)
 */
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

        // فلترة المواد حسب الحالة (active أو disabled)
        if ($request->filled('status')) {
            $query->where('status', $request->input('status'));
        }

        // السماح بتحديد عدد النتائج في الصفحة (مثلاً للقوائم المنسدلة) مع حد أقصى 200
        $perPage = min(max($request->integer('per_page', 10), 1), 200);
        $courses = $query->latest()->paginate($perPage);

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

    // تعديل بيانات المادة الدراسية مع إرسال إشعارات إذا تم تعطيلها
    public function update(UpdateCourseRequest $request, Course $course): JsonResponse
    {
        $wasActive = $course->status === 'active';
        $validated = $request->validated();

        DB::transaction(function () use ($course, $validated, $wasActive, $request): void {
            $course->update($validated);

            // عند تحويل المادة من فعالة إلى معطلة نبلغ الأستاذ والطلاب المسجلين فيها
            if ($wasActive && ($validated['status'] ?? $course->status) === 'disabled') {
                $this->notifyCourseDisabled($course, $request->user()->id);
            }
        });

        return response()->json([
            'message' => 'Course updated successfully.',
            'data' => new CourseResource($course->fresh(['teacher'])->loadCount('students')),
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

    // حذف مادة دراسية أو تعطيلها تلقائياً إذا كان هناك طلاب مسجلون فيها
    public function destroy(Request $request, Course $course): JsonResponse
    {
        // إذا كان للمادة طلاب مسجلون لا نحذفها حفاظاً على السجلات والعلامات بل نحول حالتها إلى disabled
        if ($course->students()->exists()) {
            DB::transaction(function () use ($course, $request): void {
                $alreadyDisabled = $course->status === 'disabled';
                $course->update(['status' => 'disabled']);

                if (! $alreadyDisabled) {
                    $this->notifyCourseDisabled($course, $request->user()->id);
                }
            });

            return response()->json([
                'message' => 'This course has enrolled students, so it was marked as disabled and notifications were sent to the teacher and enrolled students.',
                'disabled' => true,
                'data' => new CourseResource($course->fresh(['teacher'])->loadCount('students')),
            ], 200);
        }

        $course->delete();

        return response()->json([
            'message' => 'Course deleted successfully.',
            'disabled' => false,
        ], 200);
    }

    // إرسال إشعارات للمعلم والطلاب المسجلين عند تعطيل المادة الدراسية
    private function notifyCourseDisabled(Course $course, int $senderId): void
    {
        $title = "Course Disabled: {$course->course_code}";
        $message = "The course {$course->course_code} - {$course->course_name} is no longer available and has been marked as disabled by the administration.";

        // إشعار المعلم المكلف بالمادة إن وجد
        $teacherUserId = $course->teacher()->value('user_id');
        if ($teacherUserId) {
            Notification::create([
                'sender_id' => $senderId,
                'recipient_id' => $teacherUserId,
                'target_role' => 'teacher',
                'title' => $title,
                'message' => $message,
                'is_read' => false,
            ]);
        }

        // إشعار كل طالب مسجل في المادة لمرة واحدة فقط
        $studentUserIds = $course->students()
            ->pluck('students.user_id')
            ->filter()
            ->unique();

        foreach ($studentUserIds as $userId) {
            Notification::create([
                'sender_id' => $senderId,
                'recipient_id' => $userId,
                'target_role' => 'student',
                'title' => $title,
                'message' => $message,
                'is_read' => false,
            ]);
        }
    }
}
