<?php

namespace App\Http\Controllers\Api\Teacher;

use App\Http\Controllers\Controller;
use App\Http\Requests\Teacher\StoreMaterialRequest;
use App\Http\Resources\MaterialResource;
use App\Models\Course;
use App\Models\CourseMaterial;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Storage;

class MaterialController extends Controller
{
    // عرض المذكرات التعليمية الخاصة بمادة يدرّسها المعلم الحالي
    public function index(Request $request, Course $course): AnonymousResourceCollection|JsonResponse
    {
        $teacher = $request->user()->teacher;

        // التأكد من أن المعلم الحالي هو المسؤول عن تدريس هذه المادة
        if (! $teacher || $course->teacher_id !== $teacher->id) {
            return response()->json([
                'message' => 'Forbidden. You are not assigned to this course.',
            ], 403);
        }

        $materials = $course->materials()->latest()->get();

        return MaterialResource::collection($materials);
    }

    // رفع مذكرة تعليمية جديدة وحفظ الملف على السيرفر ومعلوماته في قاعدة البيانات
    public function store(StoreMaterialRequest $request): JsonResponse
    {
        $teacher = $request->user()->teacher;
        $validated = $request->validated();

        $course = Course::findOrFail($validated['course_id']);

        // منع المعلم من رفع ملفات لمادة لا يدرّسها
        if (! $teacher || $course->teacher_id !== $teacher->id) {
            return response()->json([
                'message' => 'Forbidden. You are not assigned to this course.',
            ], 403);
        }

        $file = $request->file('file');
        // حفظ الملف فعلياً في storage/app/public/materials باسم عشوائي فريد
        $path = $file->store('materials', 'public');

        // حفظ مسار الملف وبياناته الأصلية في جدول course_materials
        $material = CourseMaterial::create([
            'course_id' => $course->id,
            'teacher_id' => $teacher->id,
            'title' => $validated['title'],
            'description' => $validated['description'] ?? null,
            'file_path' => $path,
            'file_name' => $file->getClientOriginalName(),
            'file_size' => $file->getSize(),
            'file_type' => $file->getClientOriginalExtension(),
        ]);

        return response()->json([
            'message' => 'Material uploaded successfully.',
            'data' => new MaterialResource($material),
        ], 201);
    }

    // حذف المذكرة التعليمية من قرص السيرفر ومن قاعدة البيانات معاً
    public function destroy(Request $request, CourseMaterial $material): JsonResponse
    {
        $teacher = $request->user()->teacher;

        // التأكد من أن المعلم الحالي هو صاحب المذكرة قبل السماح بالحذف
        if (! $teacher || $material->teacher_id !== $teacher->id) {
            return response()->json([
                'message' => 'Forbidden. You do not own this material.',
            ], 403);
        }

        // حذف الملف الفعلي من مجلد التخزين إذا كان موجوداً
        if ($material->file_path && Storage::disk('public')->exists($material->file_path)) {
            Storage::disk('public')->delete($material->file_path);
        }

        // حذف السجل من جدول course_materials في قاعدة البيانات
        $material->delete();

        return response()->json([
            'message' => 'Material deleted successfully.',
        ], 200);
    }
}
