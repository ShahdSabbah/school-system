<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreTeacherRequest;
use App\Http\Requests\Admin\UpdateTeacherRequest;
use App\Http\Resources\TeacherResource;
use App\Models\Teacher;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;

/**
 * إدارة حسابات وسجلات المعلمين من جهة مدير النظام.
 * برمجة وتطوير الباك إند: شهد صباح (Shahd Sabbah)
 */
class TeacherController extends Controller
{
    // عرض قائمة المعلمين مع دعم البحث والترقيم (Pagination)
    public function index(Request $request): AnonymousResourceCollection
    {
        // تحميل علاقة المستخدم وحساب عدد المواد لتجنب مشكلة N+1 Queries
        $query = Teacher::with('user')->withCount('courses');

        // تطبيق البحث بالاسم أو البريد أو التخصص إذا تم إرسال search
        if ($request->filled('search')) {
            $search = $request->input('search');
            $query->where(function ($q) use ($search): void {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('specialization', 'like', "%{$search}%");
            });
        }

        // السماح بتحديد عدد النتائج في الصفحة (مثلاً لقائمة تعيين المعلم) مع حد أقصى 200
        $perPage = min(max($request->integer('per_page', 10), 1), 200);
        $teachers = $query->latest()->paginate($perPage);

        return TeacherResource::collection($teachers);
    }

    // إضافة معلم جديد بإنشاء سجل في جدول users ثم جدول teachers داخل Transaction
    public function store(StoreTeacherRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $teacher = DB::transaction(function () use ($validated): Teacher {
            // إنشاء حساب الدخول أولاً بدور teacher
            $user = User::create([
                'username' => $validated['username'],
                'email' => $validated['email'],
                'password' => $validated['password'],
                'role' => 'teacher',
                'is_active' => true,
            ]);

            // إنشاء الملف الشخصي للمعلم وربطه برقم الحساب
            return Teacher::create([
                'user_id' => $user->id,
                'name' => $validated['name'],
                'email' => $validated['email'],
                'phone' => $validated['phone'] ?? null,
                'specialization' => $validated['specialization'] ?? null,
            ]);
        });

        return response()->json([
            'message' => 'Teacher created successfully.',
            'data' => new TeacherResource($teacher->load('user')),
        ], 201);
    }

    // عرض تفاصيل معلم محدد مع حسابه ومواده
    public function show(Teacher $teacher): JsonResponse
    {
        $teacher->load('user')->loadCount('courses');

        return response()->json([
            'data' => new TeacherResource($teacher),
        ], 200);
    }

    // تعديل بيانات المعلم وحسابه معاً داخل Transaction
    public function update(UpdateTeacherRequest $request, Teacher $teacher): JsonResponse
    {
        $validated = $request->validated();

        DB::transaction(function () use ($validated, $teacher): void {
            // تجهيز الحقول المطلوب تحديثها في جدول users فقط
            $userData = [];

            if (array_key_exists('username', $validated)) {
                $userData['username'] = $validated['username'];
            }

            if (array_key_exists('email', $validated)) {
                $userData['email'] = $validated['email'];
            }

            if (array_key_exists('is_active', $validated)) {
                $userData['is_active'] = $validated['is_active'];
            }

            // تحديث كلمة المرور فقط إذا تم إدخال قيمة جديدة غير فارغة
            if (! empty($validated['password'])) {
                $userData['password'] = $validated['password'];
            }

            if (! empty($userData)) {
                // استدعاء update على النموذج نفسه لتفعيل تشفير كلمة المرور التلقائي في casts
                $teacher->user->update($userData);
            }

            // تحديث بيانات الملف الشخصي في جدول teachers
            $teacher->update([
                'name' => $validated['name'] ?? $teacher->name,
                'email' => $validated['email'] ?? $teacher->email,
                'phone' => array_key_exists('phone', $validated) ? $validated['phone'] : $teacher->phone,
                'specialization' => array_key_exists('specialization', $validated) ? $validated['specialization'] : $teacher->specialization,
            ]);
        });

        return response()->json([
            'message' => 'Teacher updated successfully.',
            'data' => new TeacherResource($teacher->fresh(['user'])),
        ], 200);
    }

    // حذف ناعم (Soft Delete) للمعلم وحسابه مع إبقاء البيانات المرتبطة محفوظة في قاعدة البيانات
    public function destroy(Teacher $teacher): JsonResponse
    {
        DB::transaction(function () use ($teacher): void {
            $user = $teacher->user;
            if ($user) {
                $user->update(['is_active' => false]);
                $user->tokens()->delete();
                $user->delete();
            }

            $teacher->delete();
        });

        return response()->json([
            'message' => 'Teacher deleted successfully.',
        ], 200);
    }
}
