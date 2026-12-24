<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreScheduleRequest;
use App\Models\CourseSchedule;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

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

    // إضافة موعد حصة جديدة لمادة دراسية
    public function store(StoreScheduleRequest $request): JsonResponse
    {
        $schedule = CourseSchedule::create($request->validated());

        return response()->json([
            'message' => 'Schedule slot created successfully.',
            'data' => $schedule->load('course'),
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
