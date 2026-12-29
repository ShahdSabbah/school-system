<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreScheduleRequest;
use App\Models\Course;
use App\Models\CourseSchedule;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * إدارة الجدول الدراسي ومنع تعارض المواعيد للمادة أو المعلم أو القاعة.
 * برمجة وتطوير الباك إند: شهد صباح (Shahd Sabbah)
 */
class ScheduleController extends Controller
{
    // عرض مواعيد الجدول الدراسي مع إمكانية الفلترة حسب المادة
    public function index(Request $request): JsonResponse
    {
        $query = CourseSchedule::with('course.teacher');

        if ($request->filled('course_id')) {
            $query->where('course_id', $request->integer('course_id'));
        }

        $schedules = $query->orderBy('day_of_week')->orderBy('start_time')->get();

        return response()->json([
            'data' => $schedules,
        ], 200);
    }

    // إضافة موعد حصة جديدة لمادة دراسية مع منع تعارض الوقت للمادة أو الأستاذ أو القاعة
    public function store(StoreScheduleRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $course = Course::with('teacher')->findOrFail($validated['course_id']);

        // توحيد صيغة الوقت إلى HH:MM:SS لضمان دقة المقارنة في MySQL و SQLite
        $startTime = strlen($validated['start_time']) === 5
            ? $validated['start_time'].':00'
            : $validated['start_time'];
        $endTime = strlen($validated['end_time']) === 5
            ? $validated['end_time'].':00'
            : $validated['end_time'];

        $day = $validated['day_of_week'];
        $room = isset($validated['room_location']) ? trim($validated['room_location']) : '';

        // 1. فحص تعارض لنفس المادة في نفس اليوم والوقت
        $courseConflict = CourseSchedule::where('course_id', $course->id)
            ->where('day_of_week', $day)
            ->where('start_time', '<', $endTime)
            ->where('end_time', '>', $startTime)
            ->first();

        if ($courseConflict) {
            return response()->json([
                'message' => sprintf(
                    'Schedule conflict: %s already has a session on %s from %s to %s.',
                    $course->course_code,
                    $day,
                    substr($courseConflict->start_time, 0, 5),
                    substr($courseConflict->end_time, 0, 5)
                ),
            ], 422);
        }

        // 2. فحص تعارض لنفس الأستاذ في نفس اليوم والوقت (حتى لو لمادة أخرى)
        if ($course->teacher_id) {
            $teacherConflict = CourseSchedule::with('course')
                ->where('day_of_week', $day)
                ->where('start_time', '<', $endTime)
                ->where('end_time', '>', $startTime)
                ->whereHas('course', fn ($q) => $q->where('teacher_id', $course->teacher_id))
                ->first();

            if ($teacherConflict) {
                return response()->json([
                    'message' => sprintf(
                        'Teacher schedule conflict: %s is already teaching %s on %s from %s to %s.',
                        $course->teacher?->name ?? 'This teacher',
                        $teacherConflict->course?->course_code ?? 'another course',
                        $day,
                        substr($teacherConflict->start_time, 0, 5),
                        substr($teacherConflict->end_time, 0, 5)
                    ),
                ], 422);
            }
        }

        // 3. فحص تعارض لنفس القاعة الدراسية في نفس اليوم والوقت (إن تم تحديدها)
        if ($room !== '') {
            $roomConflict = CourseSchedule::with('course')
                ->where('day_of_week', $day)
                ->where('start_time', '<', $endTime)
                ->where('end_time', '>', $startTime)
                ->whereRaw('LOWER(TRIM(room_location)) = ?', [mb_strtolower($room)])
                ->first();

            if ($roomConflict) {
                return response()->json([
                    'message' => sprintf(
                        'Room conflict: %s is already booked for %s on %s from %s to %s.',
                        $room,
                        $roomConflict->course?->course_code ?? 'another course',
                        $day,
                        substr($roomConflict->start_time, 0, 5),
                        substr($roomConflict->end_time, 0, 5)
                    ),
                ], 422);
            }
        }

        $validated['start_time'] = $startTime;
        $validated['end_time'] = $endTime;
        if ($room !== '') {
            $validated['room_location'] = $room;
        }

        $schedule = CourseSchedule::create($validated);

        return response()->json([
            'message' => 'Schedule slot created successfully.',
            'data' => $schedule->load('course.teacher'),
        ], 201);
    }

    // حذف موعد حصة من الجدول الدراسي
    public function destroy(CourseSchedule $schedule): JsonResponse
    {
        $schedule->delete();

        return response()->json([
            'message' => 'Schedule slot deleted successfully.',
        ], 200);
    }
}
