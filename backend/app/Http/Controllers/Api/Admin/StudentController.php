<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreStudentRequest;
use App\Http\Requests\Admin\UpdateStudentRequest;
use App\Http\Resources\StudentResource;
use App\Models\Student;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;

/**
 * إدارة حسابات وسجلات الطلاب من جهة مدير النظام.
 * برمجة وتطوير الباك إند: شهد صباح (Shahd Sabbah)
 */
class StudentController extends Controller
{
    // عرض قائمة الطلاب مع دعم البحث والفلترة حسب السنة الدراسية والترقيم
    public function index(Request $request): AnonymousResourceCollection
    {
        // تحميل علاقة الحساب وحساب عدد المواد المسجلة لتجنب تكرار الاستعلامات
        $query = Student::with('user')->withCount('courses');

        // البحث بالاسم أو البريد الإلكتروني
        if ($request->filled('search')) {
            $search = $request->input('search');
            $query->where(function ($q) use ($search): void {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
            });
        }

        // فلترة الطلاب حسب الصف أو السنة الدراسية إذا تم تمريرها
        if ($request->filled('academic_year')) {
            $query->where('academic_year', $request->input('academic_year'));
        }

        // السماح بتحديد عدد النتائج في الصفحة (مثلاً للقوائم القابلة للبحث) مع حد أقصى 200
        $perPage = min(max($request->integer('per_page', 10), 1), 200);
        $students = $query->latest()->paginate($perPage);

        return StudentResource::collection($students);
    }

    // إضافة طالب جديد في جدول users وجدول students داخل Transaction واحدة
    public function store(StoreStudentRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $student = DB::transaction(function () use ($validated): Student {
            // إنشاء حساب الدخول أولاً بدور student
            $user = User::create([
                'username' => $validated['username'],
                'email' => $validated['email'],
                'password' => $validated['password'],
                'role' => 'student',
                'is_active' => true,
            ]);

            // إنشاء سجل الطالب وربطه بحساب الدخول
            return Student::create([
                'user_id' => $user->id,
                'name' => $validated['name'],
                'email' => $validated['email'],
                'phone' => $validated['phone'] ?? null,
                'address' => $validated['address'] ?? null,
                'date_of_birth' => $validated['date_of_birth'] ?? null,
                'academic_year' => $validated['academic_year'] ?? null,
            ]);
        });

        return response()->json([
            'message' => 'Student created successfully.',
            'data' => new StudentResource($student->load('user')),
        ], 201);
    }

    // عرض تفاصيل طالب محدد
    public function show(Student $student): JsonResponse
    {
        $student->load('user')->loadCount('courses');

        return response()->json([
            'data' => new StudentResource($student),
        ], 200);
    }

    // تعديل بيانات الطالب وحسابه معاً داخل Transaction
    public function update(UpdateStudentRequest $request, Student $student): JsonResponse
    {
        $validated = $request->validated();

        DB::transaction(function () use ($validated, $student): void {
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

            if (! empty($validated['password'])) {
                $userData['password'] = $validated['password'];
            }

            if (! empty($userData)) {
                // استدعاء update على الموديل نفسه لضمان تشفير كلمة المرور تلقائياً
                $student->user->update($userData);
            }

            $student->update([
                'name' => $validated['name'] ?? $student->name,
                'email' => $validated['email'] ?? $student->email,
                'phone' => array_key_exists('phone', $validated) ? $validated['phone'] : $student->phone,
                'address' => array_key_exists('address', $validated) ? $validated['address'] : $student->address,
                'date_of_birth' => array_key_exists('date_of_birth', $validated) ? $validated['date_of_birth'] : $student->date_of_birth,
                'academic_year' => array_key_exists('academic_year', $validated) ? $validated['academic_year'] : $student->academic_year,
            ]);
        });

        return response()->json([
            'message' => 'Student updated successfully.',
            'data' => new StudentResource($student->fresh(['user'])),
        ], 200);
    }

    // حذف ناعم (Soft Delete) للطالب وحسابه مع إبقاء سجلاته وعلاماته وحضوره محفوظة في قاعدة البيانات
    public function destroy(Student $student): JsonResponse
    {
        DB::transaction(function () use ($student): void {
            $user = $student->user;
            if ($user) {
                $user->update(['is_active' => false]);
                $user->tokens()->delete();
                $user->delete();
            }

            $student->delete();
        });

        return response()->json([
            'message' => 'Student deleted successfully.',
        ], 200);
    }
}
